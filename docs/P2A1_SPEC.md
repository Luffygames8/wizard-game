# P2A-1 "The morning after": specification (owner-authorised)

Scope: going home to sleep, talking for opening lives, guardian, one witnessing peer, an opening-only teacher outdoors, permission and voluntary disclosure, the existing free lesson, the orchard question and a remembered response. **Not in scope:** schoolroom (P2A-2), orchard map and evidence (P2B), combat, new art, map changes, succession, rumor or deception systems, any Phase XIV-XVI implementation. Opening-test lives only (`?opening=1`); no `SAVE_VERSION` change.

## Acceptance criteria (written before the code)
1. After midnight, "Go home and sleep until morning" (Start menu, opening lives) advances to 06:00, free, without moving the hero or needing a home map. Before waiting for the awakening the menu says whether this spot counts as being at the ceremony.
2. From 06:00 to 20:00 after the awakening, the guardian, one witness peer (if one is eligible) and the teacher stand outdoors in Millbrook and can be talked to with the visible controls.
3. **Knowledge** is only: what a person witnessed (the awakening record's witness list), what the hero told them, or what a witness passed on with permission. Otherwise they know nothing. Told or passed-on knowledge is never erased. No one knows talent tiers, and no dialogue states them.
4. Public path: the witness asks to tell the teacher: yes (teacher learns it, by relay), no, keep it between us, or decide later. Private path: nobody knows; the hero may tell the guardian or teacher, now or later, or keep it private. Neither choice is strictly better: each gives its own small one-time relationship change and its own later line.
5. A dead or departed witness is never asked or quoted; with no eligible witness the introduction is neutral.
6. The free lesson is the existing one (once a day, three hours); it is followed once by the teacher's orchard question: accept, decline or think about it. A declined or undecided hero can accept later. The teacher acknowledges the answer on later visits.
7. No repeated lesson, XP, money, relationship reward or story step; no random childhood event during an opening life; an empty wallet can do everything.
8. Every decision survives save and reload. P1 and P1B opening saves load and can continue; ordinary lives and their random streams are unchanged.

## Design
State is plain flags (`morning:*`) plus the generated teacher's id, so it needs no migration and is inert if the code is removed. Opening permissions live in one place (`src/core/opening.ts`). The teacher is generated for opening lives only, from a derived stream (a content NPC would consume the main stream for every new life). Scenes are ordinary events that are never drawn at random; which one plays is decided from the saved state, so no conversation consumes randomness. The people are placed by the existing presence hook; talking uses the existing `spatial_talk` action through a talk-provider hook.

## Decisions taken as approved
Disclosure shares only that the hero awakened and how it felt. The guardian knows only if they witnessed it or are told. The existing ceremony boundary (paving plus two tiles) stays for now. A secret not yet told can be told later; told knowledge stays.

## Audit corrections
A classmate asked after the hero had told the teacher now asks and is told by the hero (no unprompted knowledge). A permission answer belongs to the classmate asked (`morning:asked`); a replacement witness asks afresh, or says nothing if the teacher already has it with leave. The lesson is offered again each day. Scene wording no longer assumes "last night" or morning.
**Rollback exception:** reverting the code leaves saves playable, except a save taken while a P2A-1 scene is open, which would reference a missing event: close the scene before rolling back. The older per-action `child_exception` flags are still set at creation so P1B code keeps working with newer saves; the rule in `src/core/opening.ts` is the authority.

## Closeout (owner-approved after the phone review): household living costs
**Rule:** a dependent child of an opening-test life (age below 16) has routine living expenses paid by the household.
**Acceptance criteria (written before the change):**
1. The allowance is unchanged by living expenses at the season boundary, whether it is zero or positive: at the first midnight and at every later season while under 16.
2. No social-class drop, "slips" message or ledger entry comes from those expenses, and no class rise is earned from them.
3. The household's money is neither shown nor handed over; no gold is added.
4. The boundary that ends the last season lived at 15 is still covered; from the first season lived at 16 the ordinary charge applies, exactly as for anyone. (Coverage ends at age 16, not at the later coming-of-age choice.)
5. Saving and reloading just before midnight gives the same result as not reloading.
6. Ordinary lives, adult economics and seeded randomness are unchanged.
7. Awakening, disclosure and lesson behaviour are unchanged.
Not covered: gold already taken from a save before this change is not given back.
Not a living cost and not changed: the existing companion-betrayal event can still take a coin from a child (seen in some longer runs).
