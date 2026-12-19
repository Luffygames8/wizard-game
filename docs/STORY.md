# Arcane Life: Story Bible (DRAFT FOR OWNER REVIEW)

**Status:** revision 2, incorporating the owner's answers. Nothing here is implemented. Names, events and structure are *proposals*
unless listed as **existing canon**. Section 16 lists what is settled and what is still open.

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
| G10 | The organisation does not cause everything. | Section 13 keeps the four legendary threats independent. |
| G11 | Legitimate institutions stay legitimate. The Fourth Crown influences **particular officials and decisions**, it does not own an institution. | Content rule: no institution is flagged "org-controlled". Org effects attach to named people or decisions. |
| G12 | An academic, craft or social life never requires the story. | The sim runs an academic-career bot for 40 years and asserts it never meets a forced org event. |
| G13 | The organisation's **long-term ambitions** are separate from the **part that advances by itself**. Ambitions move only through the player. | Section 7 lists both; a test asserts no ambition flag is set by drift. |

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
- Binding owner decisions that remain: unique items exist once; no beast feeding. (Family, marriage, biological children, adoption, apprentices, living predecessors and voluntary succession are retained as long-term design possibilities, **not authorised for implementation now**; see CLAUDE.md.)

---

## 3. The organisation: the Fourth Crown

### Name and meaning *(approved)*
**The Fourth Crown.** It answers the Wars of the Three Crowns. Its founders held that those wars proved no single crown can be trusted,
and that a **fourth**, held by no king, would end them for good.

### Visual identity (designed to work at 16×16 pixels) *(approved)*
- **Sigil: the Empty Circle.** A plain ring with nothing in it: the crown no one wears.
- **Palette: ash grey, bone white, one thread of pale gold.**
- **Dress: the gold thread.** Grey travelling cloaks. Rank is a single gold thread at hem or collar, and nothing else is ever worn.
- **Voice:** courteous, formal, never threatening. Members say "with respect" and "it is arranged". Their kindness is real.

**An important distinction:** the Empty Circle is *older than the organisation*. It was the seal of the **Lyceum Age** scholars
(nine hundred years ago): knowledge without a king. Lyceum-descended academies still carry it as a heritage mark on crests and
old exam stationery, and it means nothing sinister there. What marks a member is the **gold thread**, not the circle. A player cannot
assume every circle is the Fourth Crown, and the world's honest institutions are not tainted by it.

### Connection to the world's history and politics *(proposed canon, to confirm)*
- **The Three Crowns.** The Sun Crown of Aldermere (the royal house, with Solenne's Church of the Dawn behind it), the Iron Crown of the
  Deep Holds (Ironpeaks), and the Leaf Crown of the Sylvan Court (Lumenhal). The Northmarch clans never took a crown, and the Tidelands'
  ports bought their way out of every war. The Hollow Deep kept out of it. Those facts already match the factions in the world.
- **The Lyceum Age and the Lattice.** The Lyceum Age was a golden age of scholars and peace that ended in disaster (the Drowned Lyceum is
  its ruin). Aetherfall's wards, the **Lattice**, are its surviving ward-craft. The Fourth Crown reveres the Lyceum and **remembers only
  why it was great, not why it fell**.
- **The founding.** After the last war of the Three Crowns, seven survivors met and found a Lyceum text arguing for a council of examined
  scholars to arbitrate between kings. They swore no war would be fought again. They called their plan the **Concord**.
- **Politics today.** The organisation works through the rivalries already in the world: the Chancellor against the Duchess at court,
  the clans against the crown, the Deep Holds' grudges, the Consortium's profits.

### Ideology: "Order is mercy"
- Freedom produces feuds, famine, monsters and wars. Someone always pays for it, usually someone who never had a say.
- Talent is wasted when it is not found and placed. A world that finds every gift ends poverty and waste. *(This is why they care about
  exams and recruitment, but the exams themselves are not theirs. See section 11.)*
- Power is a danger unless it is **licensed**: magic, arms, trade and teaching held only by those proven fit and accountable to a Charter.
- The goal is the **Concord**: one world governed under a *Charter* the old Crowns sign voluntarily, or are brought to sign. The Fourth Crown
  does not want a throne. It wants to be the hand behind every throne.

The ideology is **partly right**, deliberately. The harm is in the means: surveillance, placement without consent, quiet coercion, and a
willingness to remove people who will not be placed.

### Long-term ambitions *(none of these advances with time; see section 7)*
1. Place its people in the bodies that train and place talent: academies, guilds, courts.
2. Gain legitimacy through patronage rather than conquest.
3. Bring the old Crowns to sign the **Charter of Concord**.
4. Master the **Lattice**: wards that listen and bind, which would let the Concord *enforce* oaths. This turns benevolent order into tyranny.

## 4. Leadership *(approved in outline; names other than Isaura Venn are placeholders)*

### The Regent: Isaura Venn
- **Appearance:** about seventy, small, upright, always in grey with a single gold thread. Reading glasses on a chain. Remembers everyone's name.
- **Background:** a prodigy at the Royal Arcanum who became a royal adviser. She lost her family in the border fighting after the last Crown
  dispute and concluded that the failure was *structural*, not moral.
- **Personality:** gentle, precise, patient, truly kind to individuals. She apologises before she does harm. She cannot bear being shown that
  her method has a cost, so she does not look.
- **Motivation:** nobody should ever bury a child over a border.
- **Flaw:** certainty. She has stopped asking whether the people being "placed" want to be.
- **Can be persuaded** only by someone who has earned her respect, and only with *evidence about people*, not arguments about principle.

### The Four Seats
Each Seat is a person with their own motive, a private doubt, a relationship that matters to them and an ambition. They are not interchangeable.

**The Chair: Oswin Tarrant** *(Aetherfall: a professorship at the Concordium and one voice among many on its Examination Board)*
- *Wants:* a world where no child's gift goes unfound. *Believes sincerely in merit.*
- *Doubt:* he has begun to notice that "fit" means whatever he already values.
- *Relationship:* Venn's former pupil and her favourite. He loves her as a teacher and does not know what the Lantern keeps on the children he has placed.
- *Ambition:* to be named heir. *Rival:* the Ledger, over funding.

**The Ledger: Marguerite Dessane** *(Saltmere: counting-houses of the Tide Consortium)*
- *Wants:* stability that pays. She funds the Concord and has stopped believing in it.
- *Doubt:* none she admits. She is quietly building her own fortune and a successor faction.
- *Relationship:* Venn's oldest friend, and the holder of her family's papers, which she has never used.
- *Ambition:* to outlast the Regent. *Rival:* the Chair.

**The Lantern: "Caul"** *(Aldermere's court; roams)*
- *Wants:* secrets, because secrets cannot be argued with.
- *Doubt:* has begun to keep some secrets from the Regent, which has never happened before.
- *Relationship:* Venn once saved Caul from the gallows. The loyalty is personal, not ideological.
- *Ambition:* to be indispensable. *Rival:* the Blade.

**The Blade: Warden-General Rhosyn Dray** *(Aetherfall and Anvilspire; the Garrison Companies and the Imperial Sword Order's officers)*
- *Wants:* the Charter now, before another war. Honest, brave, sincerely sickened by what delay costs.
- *Doubt:* she knows the Regent forbids force because it would lose legitimacy, and suspects the Regent is simply afraid.
- *Relationship:* served in the border war that took Venn's family. They share grief and guilt.
- *Ambition:* to be allowed. *Rival:* the Lantern.

**Fault lines (usable by any approach):** the Ledger and the Chair fight over money. The Blade wants force and the Regent forbids it. The Lantern holds
secrets about all three. The Regent's heir is unnamed and every Seat believes it is them.

### Candidate links to existing NPCs *(still needs your review of their current events)*
- **Lord Chancellor Orrin Vale** could be a *collaborator*, not a member: he cooperates because the Fourth Crown keeps the realm solvent, and he keeps a list of what it owes him.
- **Magister Ottilie Quill** (Aldermere scholar) could be a Correspondent who does not know whom she informs.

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

### Members with their own lives *(sample, placeholders)*
| Member | Rank | What they want |
|---|---|---|
| **Ansel Roake** | Warden, Heartlands | A Seat. A careful administrator who counts allies, not enemies. |
| **Hild Varga** | Warden, Ironpeaks | Ex-Garrison. Loyal to the Blade, and uneasy about the Lantern's methods. |
| **Torvald Eke** | Warden, Northmarch | Half-sympathises with the clans. Quietly negotiating for them to keep their moots. |
| **Sennet Ilvarra** | Warden, Sylvara | An idealist who sincerely believes the Concord would protect the forest. |
| **Pieter Marsh** | Warden, Tidelands | The Ledger's creature, skimming a little for himself. |
| **Calla Reeve** | Wright (a sub-dean at the Royal Arcanum) | A genuine scholar, flattered by patronage, who has not asked where it comes from. |
| **Dov** | Hand (a courier) | Wants out. The easiest way into the organisation, and out of it. |
| **Prof. Iven Marlow** | Sponsored | Has no idea who pays his stipend. |

Each has a personality, a motive and at least one relationship to a Seat or to someone in the world. Writing them is staged (section 15).

## 6. Regional presence and place budget

The Fourth Crown lives **inside existing places**.

| Region | Embedded in | Warden *(proposed)* | Presence |
|---|---|---|---|
| Heartlands | Aetherfall (**individual officials** at the Concordium Arcanum, the Royal Mage Association, the Imperial Sword Order's officer corps); Aldermere (court, the Royal Arcanum's staff, Adventurers' Guild assignments); Millbrook (debt market) | Ansel Roake | Heart of the organisation. Its true seat is under Aetherfall. It does **not** own the Examination Board (section 11). |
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

## 7. Independent development: ambitions versus what advances by itself

The organisation has its own life, but this section keeps that from becoming a hidden clock. Two things must not be confused.

### Long-term ambitions (advance **only** through the player)
The Charter of Concord, mastery of the Lattice, the fall or rise of a Seat, the Crowns' decisions, the Convocation. None of these changes
because time passes. Each changes only through a **chapter outcome** that the player causes or takes part in.

### What can advance by itself (bounded, local, reversible)
- **Regional influence**: a small number (0 to 2) per region. It rises and falls slowly through a seeded yearly drift, and **stops at 2 on its own**.
  Level 3 is reachable only through story events. Player action can lower it.
- **Footholds in particular institutions or merchants**, up to 3 stages each.
- **NPC affiliations and relationships** change: an official takes a patron, a guildmaster becomes a Wright, a rivalry shifts.
- **Rumours, quests, patronage offers and regional events** change. Some are generous.
- **Local politics**: a licensing rule, a new appointment, a contested election, a debt purchased.

### What influence may do (allowed): contextual, localised, reversible
Effects attach to **named people, merchants, institutions, assignments or events**, never to a whole region.
- A specific merchant who is a Correspondent may price differently, or refuse to deal with a known opponent.
- A specific official may favour or obstruct one application.
- A specific guild assignment may be easier to find, or may be a trap.
- A faction relationship may shift. A rumour may appear. A regional event may change.
- Initial balancing guideline: **no single influence effect changes a price by more than 10%**. This is a starting guideline for tuning, not a permanent universal rule.

### What influence may never do (forbidden)
- Apply a penalty to every check, merchant, institution or activity in a region.
- Close a service, remove a shop, or block an academy, guild, temple or inn.
- Reduce skill gains, health, income or XP in general.
- Remove, lock or time-limit non-organisation content.
- Kill or permanently remove an important NPC without a player-driven event.
- Make any event reachable only early and gone later.

### What changes the world permanently
Only a **chapter outcome**. Examples: a Seat falls, the Charter is signed or broken, the Lattice is taken or destroyed. All are player-initiated.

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
do not close the game and are not legacy win paths. Each is a **lifetime accomplishment** recorded in the character's chronicle with their name on it; it does not exclude, or get excluded by, any other accomplishment (a Grand Champion can also defeat the Fourth Crown). A successor inherits the changed world, not the credit.

---

## 9. Discovery: how a life meets the Fourth Crown

The first marks should be small enough to ignore. The pattern should be found by a curious player, not announced.

### Entry points by activity *(natural advantages, not restrictions)*
| Activity | What you notice | Natural for |
|---|---|---|
| **Education** | A gold-thread sponsor's seal on a scholarship letter; a classmate "placed" somewhere unexpected; one examiner's odd question. *(The Empty Circle on old exam stationery is a harmless Lyceum heritage mark, so the player must learn to tell the circle from the thread.)* | everyone who attends an academy |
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
The age-10 examination (honest, and run by honest people), a sponsor's letter, a stipend, an inn's debt that is quietly paid, a tutor who "has been sponsored", a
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

## 11. Education is legitimate and independent

The worldwide examination and the academies' recruitment are **real institutions in their own right**. They are not an extension of the Fourth Crown.
- **The Fourth Crown influences certain people and decisions**: an examiner, a secretary, a sub-dean, a patron who funds a chair. It does not control any Board.
- **A player can pursue an academic career from age 10 to old age without meeting the story.** Exams, recruitment, higher education, research
  and teaching all work without it (guardrail G12).
- **Where the story touches education, it is through specific people.** A player who is curious may notice a gold-thread sponsor, a placed classmate,
  or an odd question. A player who is not will not.
- **Academic careers give natural advantages** against the organisation (research, access to archives, relationships with faculty), but never an
  obligation. A professor, a researcher or an academy owner is a participant only if they choose to be.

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

## 13. The four legendary threats

These are **independent legendary storylines**, not parts of the organisation. **All four are available in every life.** None has a countdown.
Each already has a dungeon and a six-step chain that crosses the map.

| Storyline | Home | How a player comes to it |
|---|---|---|
| **The Hollow King** (Ossian Vire) | Bonegate, Duskhallow, the Hollow Deep | Underworld discoveries, grave-wardens, necromantic or historical research |
| **The Ember Tyrant** (Vharoskar) | Ashen Slopes, Hammerdeep, Cinderpass | Ironpeaks exploration, war-council politics in Aldermere, smith and dragon-lore routes |
| **The Hush** (the drowned spirit) | Tidelands: Coralreach, Saltmere, Mangrove Mire | Healers, sailors, alchemists, quarantine and port politics |
| **The Void Rift** (starfall) | Deepwood, Lumenhal, Thornvale, Skaldhold | Star-readers, elves, scholars, rangers and wardens |

- **Availability** depends on discoveries, exploration, qualifications, abilities, relationships and choices. Not on time, and not on a roll at birth.
- **Completing a chain is a legendary accomplishment** (a feat), not a victory and not a win path.
- **At most two optional touchpoints** link the organisation to these (for example the Ledger profiting from the Hush's quarantine, or the Chair studying the rift). Neither threat is caused by it.
- Existing saves with an unfinished chain **keep it**; finishing it counts as the matching legendary accomplishment (see `docs/DIRECTION_PLAN.md`).
- **Villain bargains** at a legend's end are kept as choices with real consequences (abilities, relationships, reputation, corruption). They are **not victories**; the redesign in `DIRECTION_PLAN.md` section 16 will remove their link to a win path.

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

## 16. Settled and open

**Settled by the owner**
- The name *the Fourth Crown*, the Empty Circle, the single gold thread, Isaura Venn, the rival Seats and the established hierarchy.
- A partly sympathetic villain whose harm is control.
- The Examination Board is legitimate and independent. The organisation influences particular officials only.
- Influence has bounded, contextual, localised and reversible mechanical effects. Ten percent is a starting guideline.
- All four legendary threats remain available in every life.
- The villain route is architected for, not written first.

**Still open**
1. **The Three Crowns** as defined in section 3 (Sun, Iron, Leaf). Confirm or revise.
2. **Names** other than Isaura Venn: the Seats, Wardens and sample members.
3. **Existing NPCs**: may Orrin Vale be a collaborator and Ottilie Quill a Correspondent? (I would first read their current events.)
4. **The five resolutions** of Chapter 5 (break it, expose it, persuade the Regent, turn it, replace the Regent).
5. **Who is written first**: a Warden, a Seat, or an ordinary Hand.
6. **The Lyceum link**: is it right that the Empty Circle is the Lyceum scholars' old seal?
