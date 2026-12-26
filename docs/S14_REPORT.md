# S14 report: life after the academy (D45)

Criteria and architect decisions: `docs/S14_SPEC.md`. Branch `claude/spatial-prototype`; stable untouched; save version 13 (state is additive and private).

## What a player gets
- About sixty authored adult experiences, each at most once in a life, at most one at a time and seasons apart. Most can be let be at no cost.
- The seven classmates come back: early letters, then years later according to how things stood on the day you left (friendship, rivalry) and what has become of them. The dead send nothing. A classmate can be written to once a year from the Year page.
- Teachers: a letter of introduction, a lecture and the student who stays behind, a disagreement with consequences years later, calls from the temple and the archive.
- All fourteen techniques have at least one adult use (a dead witness, letters in a wall, a knocking house, a cursed chest, a listened-at door, a grieving house), always beside another way or a way out.
- Four pieces of specialist work that are only ever offered, never posted. A degree or a technique is one way to do them; discipline rank or ability is another. The contract list now says what a job would be done with.
- Those dismissed, those who withdrew, the self-taught (real mastery only), those taught person to person, and successors of graduates each have their own.

## How it works
New content type `aftermath` and `systems/institutions/alumni.ts`: a season hook after ageing, a derived random stream (a life nothing applies to is unchanged), conditions that read academy records and never flags, capabilities `{craft}` and `{degree}`, marks for delayed consequences. The five S13 "later years" scenes moved into it.

## Adult lives, thirty years, 40 lives each (`scripts/adult-lives.ts`)
| Life | Experiences (mean) | Different ones seen | Specialist offers |
|---|---|---|---|
| Honours graduate | 19.4 | 28 | 1.5 |
| Ordinary graduate | 18.0 | 28 | 0.6 |
| Strong friendships | 22.8 | 33 | 1.3 |
| Unresolved rivalries | 16.1 | 24 | 0.9 |
| Unrelated profession | 19.6 | 28 | 1.3 |
| Dismissed | 4.3 | 5 | 0 |
| Withdrew | 3.4 | 4 | 0 |
| Self-taught master | 6.7 | 7 | 0 |
| Mentor-taught master | 8.7 | 9 | 0 |
| Successor of a graduate | 3.4 | 4 | 0 |

Dismissed, self-taught and successor lives share nothing with graduates; friends and rivals share two thirds. The fixtures set regard and mastery directly; they show what is offered, not how often a player would arrive there.

## Independent review
- Architect, before implementation: seven corrections, all adopted (see the spec).
- Audit: ship after fixes. Fixed: a relative who died twice; family files from academies never attended; classmates lost after leaving early (regard is now taken on the day of leaving); claims that could be false for the player; classmates' fortunes gating nothing; payments possible with no money; the dead speaking through follow-ups; three follow-ups with no free way out.

## Verification
- Full suite on the final code (8157e29; later commits change only documents and a measurement script): typecheck clean; 1,534 tests passed; production build, skills and asset checks pass.
- Browser checks by visible controls: S14 15/0, S13 21/0, S12 17/0, S11 11/0, morning 79/0, S1–S6 61, 57, 27, 17, 11, 21 (none failed), orchard 135/0, opening 46/0, save transfer 15/0, storage 103/0, four-year career 11/0, spatial smoke 221/221, touch 78/78; terrain hashes unchanged.
- Ordinary lives: 30 simulated lives identical to S12.1 (f86f3e3); run before the last audit fixes, which touch only opening-test academy and after-school content.

## Limitations and what was not done
- Non-graduates have far less than graduates: four to nine in thirty years.
- Classmates' lives are a fortune and a line, not a simulation; they do not marry, move or die because of S14.
- Professional introductions, guild recognition and teaching are authored moments, not new systems; guild rank is unaffected.
- A second academy's graduates get only the experiences that need no classmate or Ossuary teacher.
- Simulated touch and viewports only; no physical device was used.
- The bots do not use `alumni_write`.
