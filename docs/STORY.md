# Arcane Life: Story Bible (DRAFT FOR OWNER REVIEW)

**Status:** proposal. Nothing here is implemented. Every name, event and structural choice below is a *proposal* unless it is
listed as **existing canon**. Strike, rename or rewrite anything. Section 16 lists the questions that need your decision.

Arcane Life is a fantasy RPG in which you live a character's life. The organisation below is a major part of the world's
underlying story. It is **not the point of the game**. It creates opportunities for involvement and never dictates how a
life is spent.

---

## 1. Guardrails (from the owner's decisions)

These are design law for everything in this document. Each is written so that it can be tested.

| # | Rule | How it will be checked |
|---|---|---|
| G1 | No countdown, no doom clock, no game over from the organisation. | There is no loss check and no resource whose growth ends a life. A property test runs simulated lives with the organisation fully advanced and asserts no organisation-caused death or ending. |
| G2 | Independent activity is **bounded** (a fixed ceiling per region) and **reversible by the player**. | Influence is a 0–3 value per region with a hard cap. Content tests assert no effect reads "turns since start" to escalate beyond the cap. |
| G3 | Major chapters advance only through **player involvement**. Decisive confrontations are started by player actions. | Chapter gates may read player state (knowledge, relationships, rank, discoveries). They may not read the calendar. |
| G4 | Permanent world change comes from **meaningful events**, never from elapsed time. | Permanent flags are set only by chapter outcomes. |
| G5 | Nothing is lost for being late. | Every story event stays reachable at any age and any season. A content test asserts no story event is gated by an upper age or a deadline. |
| G6 | Ordinary life never becomes unplayable. | Section 7 lists the allowed and forbidden effects of influence. Services stay open, and prices and access never get worse than a small, stated limit. |
| G7 | No class is required for any solution. Classes give affinity, never exclusivity. | Every major problem lists at least three approach categories, and each has a generic attribute fallback. |
| G8 | Defeating the organisation is a **story milestone**, not a legacy victory path, and never ends the life. | It is stored apart from `victory`. See `docs/DIRECTION_PLAN.md`. |
| G9 | Embed, don't multiply. Prefer deepening existing places to adding new ones. | Section 6 sets a hard budget for organisation-specific places. |
| G10 | The organisation does not cause everything. | Section 13 keeps the existing legendary threats independent. |

---

## 2. Existing canon this story builds on

These facts are already in the repository. The organisation is written to fit them, not to replace them.

- **The Wars of the Three Crowns.** Saint Maren of the Road fought in them (`src/data/lore/figures.content.ts`). Aldric the
  Golden "claimed the first kingdom" and has no tomb.
- **The Lyceum Age**, nine hundred years ago (Ilvane the Archivist). The hidden dungeon *The Drowned Lyceum* in the Mangrove
  Mire is its ruin.
- **Aetherfall** (Heartlands, tier 5): "a city of white stone held in the sky by old wards... every second citizen is a
  scholar." It holds the *Concordium Arcanum*, the *Mages' Conclave*, the *Royal Mage Association* and the *Imperial Sword Order*.
- **Anvilspire** (Ironpeaks, tier 5): the forge-city inside a dead volcano, with the *Grand Forge Collegium*.
- **The Crown of Aldermere**, and Lord Chancellor Orrin Vale, who "keeps a list of everyone who owes him".
- Six regions, seven factions (Crown, Church of the Dawn, Northmarch clans, Sylvan Court, Deep Holds, Tide Consortium, Pale Court).
- Four gods: Solenne (dawn, crown), Morrowen (the dead), Verdana (wild), Ferrum (forge).
- The four legendary threats (Hollow King, Ember Tyrant, the Hush, the Void Rift). See section 13.
- Binding owner decisions that remain: unique items exist once; no romance, marriage or children; no beast feeding.

---

## 3. The organisation: the Fourth Crown

### Name and meaning *(proposed; alternatives in section 16)*
**The Fourth Crown.** It refers to the Wars of the Three Crowns. Its founders held that those wars were the proof that no one
crown could be trusted, and that a **fourth** one, held by no king, would end them for good.

### Visual identity (designed to work at 16×16 pixels)
- **Sigil: the Empty Circle.** A plain ring with nothing in it. It stands for the crown no one wears. It is easy to hide:
  a watermark, a chalk mark, a wax seal, an inked ring on an exam paper.
- **Palette: ash grey, bone white, one thread of pale gold.**
- **Dress: the gold thread.** Members' travelling cloaks are grey. Ranks are shown by a single thread of gold at the hem
  or collar, and no other badge is ever worn. An observant player learns to see it.
- **Voice:** courteous, formal, never threatening. Members say "with respect" and "it is arranged". Their kindness is real.

### History *(proposed canon)*
After the Three Crowns' last war, seven survivors met in a ruined hall. They were a general, a scribe, a priestess, a smith,
a merchant, a scholar and a spy. They swore that **no war would ever be fought again**. For nine generations the circle
kept that vow. It began as a peace-keeping league that arbitrated border disputes. It slowly became something else: a
patient institution that decided peace could only be *guaranteed* by controlling who holds power, wealth and knowledge.
It now holds the *Examination Board* of the Concordium Arcanum, quiet seats in several guilds, and a great deal of sealed paper.

### Ideology: "Order is mercy"
- Freedom produces feuds, famine, monsters and wars. Someone always pays for it, usually someone who never had a say.
- Talent is wasted when it is not found and not placed. A world that examines every child and places every gift ends poverty
  and waste.
- Power is a danger unless it is **licensed**: magic, arms, trade and teaching should be held only by those proven fit and
  accountable to a central charter.
- The goal is the **Concord**: one governed world under a *Charter* that the old Crowns sign voluntarily, or are brought
  to sign. The Fourth Crown does not want a throne. It wants to be the hand behind every throne.

The ideology is **partly right**. This is deliberate. A player should be able to feel the pull of it, and members should
be people, not monsters. The harm comes from the means: surveillance, placement without consent, quiet coercion, and a
willingness to remove people who will not be placed.

### Long-term objective
1. Place its people in the institutions that train and place talent (academies, guilds, courts).
2. Gain legitimacy through patronage, rather than conquest.
3. Persuade or pressure the old Crowns to sign the **Charter of Concord**.
4. Master the **Lattice**, the ward-network that keeps Aetherfall aloft and was built in the Lyceum Age. It would give the
   Concord the means to *enforce* oaths: wards that listen and bind. This is the project that turns benevolent order into
   tyranny, and it is the thing the player may ultimately stop, turn or take.

---

## 4. Leadership *(all proposed)*

### The Regent: Isaura Venn
- **Appearance:** about seventy, small, upright, always in grey with a single gold thread. Reading glasses on a chain.
  Remembers everyone's name.
- **Background:** a prodigy at the Royal Arcanum who became a royal adviser. She lost her family in the border fighting after
  the last Crown dispute. She concluded that the failure was *structural*, not moral.
- **Personality:** gentle, precise, patient, truly kind to individuals. She apologises before she does harm. She cannot bear
  being shown that her method has a cost, so she does not look.
- **Motivation:** nobody should ever bury a child over a border.
- **Flaw:** certainty. She has stopped asking whether the people being "placed" want to be.
- **Why she is not a cliché:** she can be persuaded, but only by a person who has earned her respect, and only with *evidence
  about people*, not arguments about principle.

### The Four Seats
Each Seat is an authority that can be met, studied, opposed, bargained with or replaced. Each has a rival inside the
organisation.

| Seat | Holder | Domain | Where they sit | Ambition and flaw | Rival |
|---|---|---|---|---|---|
| **The Chair** | Oswin Tarrant | Examination, education, recruitment, research | Aetherfall (Concordium Arcanum Examination Board) | Believes sincerely in meritocracy. Cannot see that "fit" is whatever he already values. Protective of the children he places. | The Ledger, over funding |
| **The Ledger** | Marguerite Dessane | Debt, commerce, patronage, supply | Saltmere (Tide Consortium counting-houses) | Pragmatist who has stopped believing in the Regent's ideals. Quietly building her own fortune and a successor faction. | The Chair |
| **The Lantern** | known only as "Caul" | Intelligence, blackmail, the Shadowhand's back channels | Roams. Anchored in Aldermere's court | Collects secrets because secrets cannot be argued with. Has begun to keep some of them from the Regent. | The Blade |
| **The Blade** | Warden-General Rhosyn Dray | Enforcement, the Garrison Companies, officers of the Imperial Sword Order | Aetherfall and Anvilspire | Impatient. Thinks the Regent's legitimacy-first plan will take too long. Honest, brave, and sincerely sickened by what a delay costs. | The Lantern |

*Internal fault lines (usable by any approach):* the Ledger and the Chair fight over money. The Blade wants to hasten the
Charter by force and the Regent forbids it. The Lantern holds secrets about all three. The Regent's chosen heir is unnamed
and every Seat believes it is them.

### Candidate links to existing NPCs *(needs your review of their current events)*
- **Lord Chancellor Orrin Vale** could be a *collaborator*, not a member: he cooperates with the Fourth Crown because it
  keeps the realm solvent, and he keeps a list of what it owes him. He can be turned in more than one direction.
- **Magister Ottilie Quill** (Aldermere scholar) could be a Correspondent who does not know whom she informs for.

---

## 5. Hierarchy: seven ranks

The same ladder describes the organisation, and the villain route, and the way a player can be *offered* membership.

| Rank | Who | What they do | Gold thread |
|---|---|---|---|
| 0. **Sponsored** | Scholars on stipends, officials with forgiven debts, children placed by the Board | Benefit. Mostly unaware. | none |
| 1. **Correspondent** | Informants and clerks | Report, copy, introduce | none |
| 2. **Hand** | Agents and fixers | Carry out arranged work | one thread, hem |
| 3. **Wright** | Cell and institution leaders (a sub-Dean, a guildmaster) | Run a local network | one thread, collar |
| 4. **Warden** | Regional leaders (one per surface region) | Hold a region's influence | two threads |
| 5. **Seat** | The four above | Run a domain | three threads |
| 6. **Regent** | Isaura Venn | Final authority | four threads |

**Military forces:** the *Garrison Companies*: mercenary and regular troops seconded through the Imperial Sword Order and
contract-smithing orders at Anvilspire. **Members** have individual stories (section 16 asks which to write first).
**Influential supporters** are Sponsored or Correspondent NPCs: nobles, guild officers, professors and merchants.

---

## 6. Regional presence and place budget

The Fourth Crown lives **inside existing places**.

| Region | Embedded in | Warden *(proposed)* | Presence |
|---|---|---|---|
| Heartlands | Aetherfall (Concordium Arcanum Examination Board, Royal Mage Association, Imperial Sword Order); Aldermere (court, Royal Arcanum, Adventurers' Guild); Millbrook (debt market) | Ansel Roake | Heart of the organisation. Its true seat is under Aetherfall. |
| Ironpeaks | Anvilspire (Grand Forge Collegium admissions, contract smithing); Hammerdeep (Deep Holds politics); Cinderpass (caravan supply) | Hild Varga | Arms and supply. Strongest ties to the Blade. |
| Northmarch | Skaldhold (clan moots, Skald Dojo, Blademasters' Hall); Frostford (tolls) | Torvald Eke | Weakest. The clans resist licensing. Home of a Warden who half-sympathises with them. |
| Sylvara | Lumenhal (Sylvan Court, Starlight Conservatory); Thornvale (alchemy supply) | Sennet Ilvarra | Subtle, courtly. Beasts and herbs are "registered". |
| Tidelands | Saltmere (Tide Consortium, Shadowhand, Tidewright College); Coralreach | Pieter Marsh | Money and information. Seat of the Ledger. |
| Hollow Deep | Duskhallow (an envoy at the Pale Court only) | the Envoy | The dead keep their own law. The Fourth Crown has no hold here and knows it. |

*Warden names are placeholders.*

### Place budget for organisation-specific maps *(hard limit)*
- **One new dungeon:** the **Lattice Vault**, beneath Aetherfall. The final act. It is the only dedicated organisation location.
- **At most four embedded back-rooms**, reached by story inside existing buildings (for instance, a sealed office behind the
  Examination Board hall, a counting-room in Saltmere, a Garrison muster hall in Anvilspire).
- **No dedicated towns and no regional fortresses.** Regional bases are rooms and offices inside buildings that already exist.

---

## 7. Independent development: bounded and reversible

The organisation has its own life even when the player ignores it. This section keeps that from becoming a hidden clock.

### Regional influence
- Each surface region has an **influence level, 0 to 3.** It is stored as a plain number. There is a hard cap.
- Influence moves in both directions. It rises through scheduled organisation activity at a low, seeded rate and *stops at
  level 2 on its own*. Only story events can set a region to 3. Player actions can lower it, and some can lock it in place.
- There is **no global stage number driving doom**. "The organisation's strength" is the sum of its regions and Seats, and
  each part can be changed independently.

### What influence may do *(allowed)*
- More NPCs with the gold thread appear in a town's institutions.
- New rumours, quests and patronage offers appear, including generous ones.
- Some NPCs change affiliation or attitude. A guildmaster may become a Wright.
- Local political events change: a licensing rule, a new Examination Board member, a debt purchase, a contested election.
- Small cosmetic changes: seals, notices, an extra Garrison patrol.

### What influence may never do *(forbidden)*
- Close a service, remove a shop, or block an academy, guild, temple or inn.
- Make anything cost more than **10%** extra, and only for a person who is openly opposing it.
- Reduce the player's skill gains, health, income or XP.
- Remove, lock or time-limit any non-organisation content.
- Kill or permanently remove an important NPC without a player-driven event.
- Cause any event that is only reachable early and gone later.

### What changes the world permanently
Only a **chapter outcome** can. Examples: a Seat falls, the Charter is signed or broken, the Lattice is taken or destroyed.
These are all player-initiated.

---

## 8. The player's story: chapters, not a timeline

There are six chapters. They are reached by what the player **knows, has and has done**, never by age or date. A player may reach
Chapter 1 at 11 or at 60, or never. Only Chapter 0 can begin without choosing to.

| Chapter | Name | What the player does | Gate (examples) |
|---|---|---|---|
| 0 | **Marks** | Sees the Empty Circle in ordinary places and does not yet know what it is. | None. Can appear from the first season of play. |
| 1 | **Pattern** | Connects marks and learns the name *Fourth Crown*. | Enough linked clues from *any* of the entry routes in section 9. |
| 2 | **Opposition** | Opposes, infiltrates or bargains with a Warden's region. Builds allies. | Chapter 1, plus an ally or a means of access. |
| 3 | **The Seats** | Faces one or more Seats in any order. Not all are required to continue. | Chapter 2 in at least one region. |
| 4 | **The Charter** | The political crisis: the Crowns are pressed to sign. The player's reputation and relationships matter most here. | Chapter 3 outcome in at least one Seat. |
| 5 | **The Convocation** | The final confrontation under Aetherfall. | The player chooses to go. |

**There is no mandatory path through Chapters 2–4.** A player can finish having confronted one Seat and gathered allies, or all four.

### How the story ends: the five resolutions of Chapter 5
Each is open to any build that has earned it. The player's *earlier choices* decide which are on offer.
1. **Break it.** Destroy the Lattice and dismantle the Fourth Crown.
2. **Expose it.** Reveal the organisation to the Crowns and the public. Its institutions are then investigated and reformed
   by others. This needs reputation, allies and proof.
3. **Persuade the Regent.** Convince Isaura Venn to stop. This needs a relationship with her or a Seat and evidence about
   people.
4. **Turn it.** Use the Charter to keep what is good about the Concord, and remove what is not: a reformed institution
   run under the player's terms.
5. **Replace the Regent** (the villain route). Possible only for a player who has joined and risen. See section 12.

**After any resolution, the life continues.** The world has changed in a lasting way and the player can keep living. Resolutions
do not close the game and are not legacy win paths.

---

## 9. Discovery: how a life meets the Fourth Crown

The first marks should be small enough to ignore. The pattern should be found by a curious player, not announced.

### Entry points by activity *(natural advantages, not restrictions)*
| Activity | What you notice | Natural for |
|---|---|---|
| **Education** | The Empty Circle watermark on an entrance exam; a classmate "placed" somewhere unexpected; an examiner's odd question | everyone who sits an exam |
| **Magic research** | Sealed stacks in the Concordium and the Royal Arcanum; a research grant with no named patron; the Lattice | wizards, scholars |
| **Guild assignments** | Contracts that all come back to the same intermediary; Garrison Companies sharing the same stamp | swordsmen, adventurers |
| **Supply and trade** | A ledger where every route leads to the same clearing house; strange demand for one reagent | alchemists, blacksmiths, merchants |
| **Beasts** | Beasts being "registered" and moved; a handler's refusal to say who pays | beast tamers |
| **Politics and relationships** | A noble who suddenly cancels a feud; a friend who stops answering letters | anyone with relationships and standing |
| **History** | The Lyceum Age records and the Wars of the Three Crowns | scholars, delvers (Drowned Lyceum) |
| **Dungeons** | Seals and signs in places that predate the organisation | delvers |
| **Crime** | A gang that is paid on time and never caught | the Shadowhand and rogues |

**Rule:** every build must have at least two natural entry routes, and every route must be open to every other build with a worse
chance (the "everyone can try, some do better" rule the existing events already follow).

### Early seeds *(ordinary life, day one)*
The age-10 examination, a scholarship letter, a stipend, an inn's debt that is quietly paid, a tutor who "has been sponsored", a
guild notice with a ring in the corner, a rival who is suspiciously well-prepared. None carries a quest marker.

---

## 10. Problems and approaches (the shape of Chapters 2–4)

Each *problem* is solved by any of several *approaches*. An approach is gated by capabilities, never by class. The table is a
sample, not a content list.

| Problem | Direct / force | Investigation / exposure | Infiltration / social | Magic / craft | Beasts / allies | Fallback |
|---|---|---|---|---|---|---|
| **Seize a Garrison muster at Anvilspire** | Beat the officers; martial rank | Prove forged orders to the Crown | Pose as a contractor | Sabotage the arms with enchanted steel | Bring allied clans | attribute check, worse odds |
| **Break the Ledger's debt chain** | Raid the counting-house | Audit the books; expose to the Tide Consortium | Befriend the clerk | Poison the ink; alchemical countermeasures | Call in favours | attribute check |
| **Reach the sealed stacks** | Break in | Win a research chair | Forge a letter of introduction | Counter-wards | Beasts to scout | attribute check |
| **Turn a Warden** | Defeat them | Show them the truth about the Charter | Befriend them | Break their oath-wards | Allies who vouch | attribute check |

Affinities (every build can do everything with a worse chance):
- **Wizard:** magical research, ward-breaking, forbidden-magic weaknesses, confronting the Chair.
- **Swordsman:** guild assignments, recognition, recruiting allies, challenging the Blade.
- **Alchemist:** supply networks, countermeasures, exposing the Ledger's trade.
- **Beast tamer:** companions and bonds, passing places where people cannot, the Lumenhal presence.
- **Blacksmith:** contract-steel evidence, arming allies, Anvilspire and the Garrison supply.
- **Rogue-style builds (stealth, infamy, Shadowhand):** infiltration, intelligence, the Lantern.
- **Ranger-style builds (wild, scouting):** routes and patrols.

*No new classes are added for this.* Rogues and rangers are build paths over existing skills and guilds, as you decided.

---

## 11. Education is the organisation's best door *(and the game's)*

The new education design (see `docs/DIRECTION_PLAN.md`) has every child examined at 10. The Fourth Crown's real power is
the **Examination Board**. This is not a bolt-on. It means:
- The player's first meeting with the organisation is an exam.
- Entry to prestigious institutions is by merit, so a later-blooming player can still enter, and may meet the Chair's
  attention at any age.
- Professors, administrators and owners of academies are natural targets for patronage and for opposition.
- A player who founds or runs an academy becomes a participant, a competitor or an ally of the Board.

---

## 12. The villain route *(architecture now, story later)*

A player may be **offered** a place, **seek** one, or **infiltrate**. The seven ranks in section 5 are the route.
- **Joining does not set morality.** A player can join sincerely, join to destroy it, or hold both feelings. The system tracks
  membership rank and *suspicion*, not alignment.
- **Cooperation without joining** is allowed (like the Chancellor). Individuals can be allies without the player wearing the thread.
- **Internal conflict is the content.** The Seats' rivalries are playable.
- **Replacing the Regent** is the fifth resolution.

**Scope:** the first release builds the *seams* (the rank track, the suspicion state, the rivalry hooks) and one rank's worth
of content. Full villain-route chapters are later (section 15).

---

## 13. What happens to the four existing Calamity storylines

These are **separate legendary threats**, not parts of the organisation. Each already has a dungeon and a chain. They become
independent regional stories with no doom clock.

| Storyline | Disposition | Notes |
|---|---|---|
| **The Hollow King** (Ossian Vire; Underworld) | **Independent legendary encounter** | Belongs to Bonegate, Duskhallow and the Pale Court. Has the best distinct identity. |
| **The Ember Tyrant** (Vharoskar; Ashen Slopes) | **Independent regional conflict / dungeon storyline** | The war council can reflect Aldermere politics, where the Fourth Crown may have a hand. The Tyrant is not theirs. |
| **The Hush** (drowned spirit; Mangrove Mire) | **Independent ancient mystery** | The quarantine can be exploited by the Ledger. The cause is not theirs. |
| **The Void Rift** (Deepwood) | **Independent ancient mystery** | The Chair may *study* it. Optional touchpoint only. |

At most **two** touchpoints connect the organisation to these. A full inventory is in `docs/DIRECTION_PLAN.md`.

---

## 14. After: a life that continues

Whether or not the player ever meets the organisation, the life goes on: study, craft, explore, found an academy, train an
apprentice, pass on a legacy. The organisation's story is one thing a life may contain.

---

## 15. Scope tiers

**Vertical slice** (the first thing to build and judge):
- One exam at 10, the Empty Circle, three early marks.
- One Seat (the Chair), one region (Heartlands), one problem with three approaches, one Warden.
- The Examination Board room as an embedded back-room.

**Initial playable RPG:**
- Chapters 0–3 for the Heartlands plus one more region; two Seats; the Regent glimpsed.
- Regional influence 0–2 in all five surface regions.
- Resolutions 1 and 2 only.

**Later:**
- All four Seats, the Charter chapter, the Lattice Vault, resolutions 3 and 4.
- The full villain route (resolution 5).
- More members with personal stories.

---

## 16. Questions for you

1. **Name and identity.** Is *the Fourth Crown* / the Empty Circle / the gold thread right? Alternatives: *The Concord* (plain,
   institutional), *The Unwritten Ledger* (commerce-flavoured).
2. **Ideology.** Are you comfortable with a partly sympathetic villain whose harm is control, not cruelty?
3. **The Three Crowns.** Should I define them (proposed: Aldermere's Sun Crown, the Deep Holds' Iron Crown, the Sylvan Court's
   Leaf Crown), or leave them vague?
4. **Names.** Isaura Venn, Oswin Tarrant, Marguerite Dessane, Caul, Rhosyn Dray and the Wardens are placeholders. Keep any?
5. **Existing NPCs.** May Orrin Vale be a collaborator and Ottilie Quill a Correspondent? (I would first check their events.)
6. **Resolutions.** Do the five resolutions cover what you want?
7. **Forbidden-effects list (section 7).** Is "10% maximum price effect" the right limit, or should influence have *no* economic effect?
8. **Who comes first** for fully written members: a Warden, a Seat, or an ordinary Hand?
