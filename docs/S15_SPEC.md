# S15: professional identity and advancement (D46)

Status: **revised after the architect review (2026-12-26). The revision below supersedes the draft design where they differ.**

## What exists and is reused
- **Disciplines and ranks** (`core/progress.ts`): seven ranks per track, talent and affinity multipliers, rank two and above need a demonstrated accomplishment ("proof"), some ranks need a trial. No rank is capped by class or schooling.
- **Proof routes**: contracts, mentors, trainers, examinations (any teacher, academy, library or hall), masterpieces, treatises, taming, discovery.
- **Work**: contracts (board and offered), guilds (ranks, promotion, assignments), smithing (forge, order book, unique works, commissions FROM NPC smiths, masterpieces), beasts (taming, bond, evolution, breeding), study (tomes, exams, treatises), businesses.
- **Standing**: fame, prestige, honor, regional reputation. None is per discipline.
- **People**: NPC relations, generated residents, mentors (`social_learn`), apprentices (`appr_take`), S13 cohort, S14 aftermath.
- **Records**: `hero.char.achievements` and `education`.

Gaps: no recognition of a discipline as such; work comes from a board, never to a person because of what they have shown; nobody remembers being a client; smithing, taming and research all resolve as the same contract roll or a season action; nothing tells a player what would prove a waiting rank.

## Design
New system `src/systems/career/` with private state `s.sys.career` (additive and lazy: no save bump; not inherited by a successor).

### 1. Deeds (one small core addition)
`core` gains `registerDeed(listener)` / `deed(s, { craft, kind, quality, region?, npc?, key })`. Systems that already resolve work call `deed` once: contracts (won), smithing (gear made or unique finished, with grade and quality), beasts (tamed, hatched, evolved, with rarity), study (examination passed, treatise accepted), commissions/cases/inquiries (below). `deed` changes nothing by itself; with no listener or a non-qualifying deed the life is byte-identical.

### 2. Professional renown
Per craft (`smithing, beasts, research, magic, martial, alchemy, faith, exploration`), a number and the best difficulty yet shown, plus per-region share. Rules: a deed scores by difficulty/quality; only a deed at or above the best of its kind scores in full, others a little; routine work (orders, ordinary contracts) stops counting at the second of five standings; each `key` scores once. Standings: Unknown, Noticed, Trusted, Renowned, Master of note. Renown is never derived from degree, gold, class, level or fame, and one craft gives nothing to another.

### 3. Opportunities
Content type `opportunity`: `{ id, craft, kind, when: Cond, weigh: { rank, renown, degree, relation }, need: number, event, once?|cooldown }`. One evaluator scores what the hero has SHOWN (rank, renown, degree rank in a related field, relation with the person, being there) against `need`; hidden talent is never read. A degree weighs like a modest amount of renown (an introduction for the inexperienced graduate); a proven independent clears high `need` without it. At most one opportunity at a time, seasons apart, a derived random stream, only for adults out of school in the world mode. Every one can be declined freely; nothing expires into a penalty.

### 4. Three paths that work differently
- **Craft (smithing): commissions for people.** A named client asks for a thing (type, least grade or quality, perhaps a material). The hero delivers an actual piece they made (`career_deliver`). Pay follows grade, material and renown, minus nothing hidden; the client keeps it and remembers; a fine piece brings them back with harder asks. One open commission; no deadline penalty beyond the client going elsewhere.
- **Living creatures (taming): cases.** Someone has a troubled creature. The hero takes charge of it over several seasons, choosing an approach each time (patience, firmness, watching); trust and temper move, tamer rank and the hero's own beasts matter; it can end well, badly, or with the creature going elsewhere. No feeding.
- **Knowledge (research): inquiries.** A question with leads. Each step is evidence gathered a different way (archive, field, witness, test); the hero may publish early and be wrong, or wait; a sound conclusion is a discovery credited to them.
Other professions keep what they have, gaining renown from deeds and a few shared opportunities (teaching, recommendation, settlement requests).

### 5. People
`s.sys.career.people[npc] = { as: client|colleague|rival|patron, met, jobs, last, good }`. Generated practitioners and clients are ordinary persistent NPCs (`meetNpc` by role); classmates and faculty keep their identity. The dead send nothing. Shared history weighs in opportunities and dialogue. Prospective apprentices use the existing `appr_take`.

### 6. Independent advancement
Commissions, cases and inquiries teach their discipline and prove a waiting rank. A line on the character sheet says what would prove it. No age gate; a late start or a change of craft works by the same rules. Repeating the same easy work teaches less and proves nothing new.

### 7. Milestones
Recorded once in `hero.char.achievements` with one log line: first important commission, first recognised discovery, first exceptional creation, a master's recognition, a difficult creature brought round, a significant collaboration. Each raises renown and opens at least one opportunity. No separate achievement rewards.

### 8. Economy
Commission and inquiry pay is bounded by difficulty and rarity, scaled modestly by renown (at most +50%), paid once per job; materials are bought at market price; one open job per path and a cooldown per client; nothing delivered can be bought and resold at a gain. A character with no money can start: cases and inquiries need none, and a first commission can be advanced the material cost.

## Revision after the architect review (supersedes sections 1-8 where they differ)
- **No numeric renown, regional share or scoring evaluator.** `s.sys.career.marks[craft][kind:difficulty]` counts qualifying deeds (the first counts fully, repeats a little, none after the third). Standing (Unknown, Noticed, Trusted, Renowned, Master of note) is a pure function of the marks: low-difficulty marks cannot carry it past a cap, and the top standing needs a hard mark and a completed job. Opportunities are gated with ordinary conditions (`renown: { craft, min }`, rank, relation, place, and `alumnus: degree` as one extra branch on entry-level offers only).
- **Deeds** (`core/deeds.ts`, `deed(s, { craft, kind, diff, npc? })`): no state, no randomness, no log of its own. Emitted on success only (won contracts, fine or better forged pieces, masterpieces and finished unique works, taming, hatching, evolving, the tamer trial, examinations and treatises). Magic, martial, alchemy, faith and exploration get contract and examination deeds in this phase.
- **Proof repair (both opening-test lives only, so ordinary lives are unchanged):** failed or partial work no longer proves a rank, and the rank-3 smithing trial also accepts a superb fine piece (otherwise a smith who is not of the Blacksmith class can never pass rank 2). Jobs can satisfy **proof** gates only; trial gates keep their trials.
- **Content and state are separate from the aftermath experiences.** The career hook runs after them, never in the same season, and keeps its own once/cooldown ledger (never `once:` or `seen`, which a successor copies). No flags, chains or scheduled events.
- **Commission:** the delivered piece must be forged by the hero (not bought, looted, commissioned from an NPC or NPC-reforged), unworn, unequipped and unflawed; pay is fixed at acceptance from the asked specification (about 0.55-0.75 of its value, superb at most +20%); one advance in a life, for a first commission only. Standing never feeds prices, fame or contract pay.
- **Clients** are chosen from adults already in the place; a new one is made only when nobody fits, and the relation is created when the job is accepted. At most eight people remembered. A dead client closes the job quietly without penalty.
- **Cut:** rival and patron roles, colleague machinery (existing classmates and mentors serve through conditions), eight fully built crafts, a promised opportunity per milestone. First content: about six commission asks, four animal cases, four inquiries and five offered contracts.
- **Milestones** are shown in a new "Work" section of the character sheet with standing in words, the open job and what would prove a waiting rank; they give no fame or XP on top of existing feats.

## Departures made while building (2026-12-26)
- **Commission pay** is not 0.55-0.75 of the piece's value. Common pieces are worth 8-60 gold, so that rate would not cover materials. Each ask now has a minimum worth (20-90 gold) so a trinket cannot answer it, and a fee of 45-280 gold for named work, at most one commission open and seasons apart.
- **Early asks use common patterns** (iron or steel): anything finer needs a blueprint most smiths do not own. The two prestige asks still need one.
- **Offers:** seven rather than five; three are only from, or about, somebody already served or work already known.
- **Unchanged from the draft but worth knowing:** the simulated player is weaker than a person at several of these paths; see the report.

## Acceptance criteria
1. A smith, a tamer and a scholar each see work come to them by name because of what they have made or shown, and the three play differently (object delivered; creature over seasons; evidence and a conclusion).
2. Renown in one craft gives nothing in another; repeated easy work stops adding; a degree alone gives an introduction, never mastery.
3. A self-taught practitioner can reach the top standing and can end above an average graduate (shown in simulation).
4. A late starter and a career changer progress; no daily obligation; no one route best for all three crafts (shown in simulation).
5. Money: no loop earns without new work; simulated earnings by skilled practitioners exceed unskilled ones without running away (reported).
6. Ordinary lives (no `?opening=1`) are unchanged; old saves load; save version 13; successors inherit no renown, jobs or milestones; reload never rerolls.
7. Browser check of each path by visible controls in both orientations; long simulated careers (S14.1 harness) for the eleven comparison groups; independent audit and recheck.

## Not in scope
A second academy, combat redesign, art, business-ownership system, succession reconstruction, romance/marriage/children.
