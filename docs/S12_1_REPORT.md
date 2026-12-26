# S12.1 report: recruitment balance, accessibility and simulation integrity

Authorised 2026-12-26 (D43), after S12 was accepted at `0094a42`. Rules as they now stand: `S12_SPEC.md`. Opening-test lives only; save version stays 13.

## What the player sees
- **Six new ways in**, inside existing academies, with places of their own: war mages (Royal Arcanum), wardens and herd physicians (Starlight), surveyors (Tidewright), remembrancers and archive (Ossuary). One application and one trial reach them all; the letter says who sent it.
- **A month of one's own work is asked everywhere:** 30 sessions beside someone in what the academy (or door) chiefly teaches. Lessons do not count. The application text says so, and a refusal for this reason says so.
- The Royal Arcanum and the invitation academies now have rivals enough to turn people away.
- Someone already studying holds no places open elsewhere. Classmates who won a place leave Millbrook when the hero is sixteen.

## A correction to the S12 figures
The S12 balance script gave practice directly (`childPractice`) when the weekly planner could not offer an interest. That skipped the scenes that unlock practice and could add sessions a player cannot get. The answer to the owner's question: all eight interests **are** reachable by real actions, but not all through the planner alone. The script now uses only actions and choices (`src/sim/childDriver.ts`), so the S12 table is superseded. Its figures for some plans were too high (martial was reported at 69%, and the same rules measured by real actions gave about 42%).

## Results: player-achievable lives (200 seeds each)
Share of lives offered at least one place. Every first offer was delivered, accepted and led to enrolment. Nothing in these lives is set by hand: no talent, practice or decision.

| Plan from age ten | Offered | Main places | Median first offer |
|---|---|---|---|
| Study only | 70% | Ossuary (archive) 70 | 12 |
| Magic | 89% | Ossuary 88, Royal 51, Concordium 19 | 12 |
| Alchemy | 94% | Tidewright 94 | 12 |
| Martial | 70% | Skald 70 | 12 |
| Smithing | 79% | Anvil 79 | 12 |
| Animals | 89% | Starlight 89 | 12 |
| Faith | 70% | Ossuary (remembrancers) 70 | 12 |
| Exploration | 83% | Starlight 80, Tidewright 55 | 12 |
| Exploration and study | 90% | Tidewright 87, Starlight 75 | 12 |
| Magic and study | 88% | Ossuary 88, Royal 59 | 12 |
| Faith and study | 76% | Ossuary 76 | 12 |
| Smithing and study | 74% | Anvil 74 | 12 |
| Alchemy and animals | 55% | Starlight 55 | 12 |
| Exploration and animals | 48% | Starlight 46 | 12 |
| Martial and magic | 44% | Royal 44 | 12 |
| Three unrelated interests | 16% | | 12 |
| Lessons only, or nothing | 0% | | |

- **Faith, exploration and study** went from closed or nearly closed to 70-83%.
- **Specialising still pays.** Complementary pairs can reinforce each other: exploration with study (90% against 83% and 70% alone), faith with study (76% against 70% each), and magic with study at the Royal Arcanum (59% against 51%), though not overall. Pairs split over two halves of a door (martial and magic, alchemy and animals) sit below either half alone: half the practice each, against real pair rivals.
- **Skipping the Assessment** closes nothing open or by portfolio (smithing 79/79, magic 89/87).
- **No teacher:** 36% (smithing) against 79% with one. **Late starts** (from 13): magic 65%, faith 43%, smithing 20%.
- **Household:** destitute to burgher, same plan: 94-95%. These are the only households the opening deals.

## Exceptional talent (synthetic: talent set by hand)
| Maximum talent and... | Offered |
|---|---|
| no practice, no lessons | 0% |
| lessons only | 0% |
| 3 weeks of practice | 0% |
| 6 weeks (about the month asked) | 25% (remembrancers only) |
| practice in something unrelated to the talent | 79%, all through what was actually practised |
| focused practice from ten (each of the eight) | 100% |
| focused practice from thirteen | 100% |

No random rejection was added. Gentry and noble households (also synthetic) match the others at 93%. A stronger or weaker unnamed field moves ordinary smithing from 100% to 20%, so competition is real and sensitive.

## Elite competition: cause and change
The cause was too few rivals: about 3 of 18 Royal places and 3 of 8 Concordium places had a qualified candidate. Fields were enlarged (Royal 300 to 1500, Concordium 40 to 240, Grand Forge 40 to 80) and the Royal's places cut from 18 to 14. No rule treats the player differently; rivals and hero are scored by one function. Paired side doors draw rivals who have done both halves. The surveyors' door still often has fewer qualified rivals than places in some years, so there it is mostly the threshold that decides.

## World consistency
- **Seats:** a student already studying no longer reserves places elsewhere, and their waiting answers are dropped. A letter they already hold stays good, so a later move is possible; using it can put that academy one over its places.
- **Classmates:** moved once, at the hero's sixteenth year, to the academy's town, unless travelling with or apprenticed to the hero. **Dependency for more:** visits, letters home, returns and their own progress need NPC schedules and travel that the world does not yet have.

## Audit (independent, read-only): ship after fixes
Fixed: a trial shown in a side door's subject counted at the main door; paired doors had almost no real rivals; a companion classmate was "leaving" every season; grown classmates were said to leave "at sixteen"; the refusal scene was out of date; a calling's starting rank counted as own work; a pair's work was not summed; the simulator forced households the opening never deals and missed the last week's answers. A later threshold change (war mages 68 to 66) and the fixes themselves were **not** re-audited; they are covered by tests and the matrix.

## Re-audit (before S13): ship after fixes
Confirmed and fixed: the rank-two alternative was not explained to a grown applicant (and is in practice unlikely to win a place; faith has no rank route at all); the trial hint and message ignored side doors; "what they teach" was broader than the rule; at a main door more practice could lower the trial mark; rivals were marked on their main interest rather than their best; thin tests. A 48-seed re-run of the affected plans matches the table above within noise.

## Verification
Final code: typecheck; 1469 unit tests (including three complete journeys by real actions, `src/sim/journeys.test.ts`); build; skill and asset checks; terrain hashes; browser checks `s1`-`s6`, `s11`, `s12`, morning, orchard, opening, transfer, storage; smoke 221/221; touch 78/78. Ordinary seeded lives (30 per meta level) are identical to the accepted S12 build apart from run time.
The matrix is 9,600 lives (200 seeds in 48 scenarios); the nine magic and martial scenarios were re-run after the last threshold change and merged. Reproduce with `npx vite-node scripts/balance-recruitment.ts -- <out.jsonl> 200 <scenario...>`, then `-- --report <files>`. Chromium emulation only; no physical phone.

## Replaced or changed tests
No test was removed. Intake tests that relied on a practice tally alone now also give the 30 sessions the new rule asks for.

## Limitations
- Simulated lives follow scripted plans; nobody has played a life to an academy by hand, and no physical phone was used.
- A side-door student takes the academy's ordinary courses (see `S13_PROPOSAL.md`).
- A grown hero still cannot sit an entrance exam in an opening life (as in S12).

## Questions for the owner
1. Is a month of own work the right price, and should lessons stay outside it?
2. Should mixed martial-magic and alchemy-animals plans be brought up to the single-discipline rates?
3. The S13 proposal's six decisions.
