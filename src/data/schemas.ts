/**
 * ARCANE LIFE — CONTENT SCHEMAS (v2)
 *
 * One zod schema per content type. Each schema is both the TypeScript type (via z.infer)
 * and the runtime validator. Content files (src/data/<type>/*.content.ts) are validated
 * against these at load time and by the test suite.
 *
 * Effects (Effect) and conditions (Cond) are open-ended: their full TS shapes are the
 * EffectOps / CondLeaves interfaces below, which systems may extend with declaration merging:
 *
 *   declare module '../../data/schemas' { interface EffectOps { myOp: { foo: number } } }
 *
 * At runtime every effect `op` and every condition key must be registered in the engine
 * registry (src/core/registry.ts); the validator rejects unknown ones.
 */
import { z } from 'zod';

// ---------------------------------------------------------------- primitives
export const Id = z.string().regex(/^[a-z0-9_:-]+$/, 'ids are lower_snake_case');
export const ATTRS = ['might', 'agility', 'intellect', 'willpower', 'charisma', 'luck'] as const;
export const Attr = z.enum(ATTRS);
export type Attr = z.infer<typeof Attr>;
/** Availability classes (roadmap §6.15): how often a thing exists in the world. Quality, uniqueness and power are separate. */
export const RARITIES = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythical', 'one_of_a_kind'] as const;
export const Rarity = z.enum(RARITIES);
export const BEAST_RARITIES = ['common', 'uncommon', 'rare', 'epic', 'mythic', 'legendary', 'primordial'] as const;
export const BeastRarity = z.enum(BEAST_RARITIES);
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
export const Season = z.enum(SEASONS);
export const TIMES = ['dawn', 'day', 'dusk', 'night'] as const;
export const TimeOfDay = z.enum(TIMES);
/** Core resources every hero has. Class power resources (mana, vigor, bond, devotion, heat…) are added by PowerSystem. */
export const CORE_RESOURCES = ['health', 'stamina', 'sanity', 'corruption', 'toxicity'] as const;
export const ELEMENTS = ['fire', 'water', 'earth', 'air', 'lightning', 'ice', 'nature', 'light', 'shadow', 'metal', 'sound', 'blood', 'death', 'mind', 'spirit', 'void', 'time', 'arcane', 'none'] as const;
export const Element = z.enum(ELEMENTS);
export const WEAPON_TYPES = ['sword', 'greatsword', 'spear', 'axe', 'bow', 'dagger', 'unarmed', 'staff', 'hammer', 'mace', 'wand', 'tome'] as const;
/** Equipment slots for armour-like gear (the off-hand is "shield": a shield, or a one-handed off-hand weapon). */
export const ARMOR_SLOTS = ['body', 'head', 'shield', 'barding', 'hands', 'feet', 'cloak', 'accessory'] as const;
/** Weapons that need both hands: the off-hand stays empty. */
export const TWO_HANDED = ['greatsword', 'bow', 'staff', 'hammer'] as const;
export const WeaponType = z.enum(WEAPON_TYPES);
export const WEAPON_GRADES = ['common', 'fine', 'masterwork', 'unique', 'ancient', 'legendary'] as const;
export const WeaponGrade = z.enum(WEAPON_GRADES);
export const ArtRef = z.object({
  /** key into src/art registry; real image assets can override it later */
  key: z.string().optional(), color: z.string().optional(), color2: z.string().optional(), shape: z.string().optional(),
}).strict();
const text = z.string().min(1);

// ---------------------------------------------------------------- effects & conditions (open unions)
/**
 * Every effect op and its arguments. Core ops are implemented in src/core/effects.ts.
 * System ops are implemented by the owning Phase 2 agent (owner noted per line).
 */
export interface EffectOps {
  // --- core
  gold: { amount: number; scale?: boolean };                 // negative fails if unaffordable unless allowDebt
  pay: { amount: number; allowDebt?: boolean };              // spend gold; creates debt if allowDebt
  debt: { amount: number };
  res: { id: string; amount: number; scale?: boolean };      // change a resource's current value
  resMax: { id: string; amount: number };
  attr: { id: Attr; amount: number };
  item: { id: string; qty?: number };                        // qty < 0 removes
  artifact: { id: string };                                  // gain an artifact (once; applies effectsOnGain)
  flag: { id: string; value?: number | boolean | string };
  unflag: { id: string };
  meter: { id: string; amount: number; key?: string; scale?: boolean };
  rel: { npc: string; amount: number };                      // npc id or "$npc" (event's npc)
  time: { slots: number };                                   // spend extra time
  age: { seasons: number };
  injury: { id: string };
  cure: { id: string };
  schedule: { event: string; inSeasons: number; location?: string };
  chain: { id: string; to: string };                         // set chain step ("start", step id, "done", "failed")
  discover: { location: string };                            // unlock a location / dungeon on the map
  travel: { location: string };
  startEvent: { event: string };                             // immediately follow with another event
  random: { options: { weight: number; effects: Effect[] }[] };
  if: { cond: Cond; then: Effect[]; else?: Effect[] };
  log: { text: string; tone?: 'good' | 'bad' | 'info' | 'gold' };
  win: { path: string; text?: string };
  lose: { cause: string; text?: string };
  // --- Agent A: creation / classes / power framework (§2, §4)
  slotsMod: { amount: number };                              // beast slot cap
  // --- Agent B: magic (§5)
  learnSchool: { school: string; rank?: number };
  schoolXp: { school: string; amount: number; source?: string }; // school "*" = best usable
  learnSpell: { spell: string };
  // --- Agent C: martial (§6)
  martialXp: { amount: number; source?: string };
  learnStyle: { style: string };
  styleXp: { style: string; amount: number; source?: string };
  // --- Agent D: alchemy (§7)
  alchemyXp: { amount: number; source?: string };
  learnRecipe: { recipe: string };
  ingredient: { id: string; qty?: number };
  potion: { id: string; qty?: number };
  // --- Agent E: smithing (§8)
  smithXp: { amount: number; source?: string };
  charXp: { amount: number; source?: string };
  revealTalent: { discipline: string };
  /** S1: an opening child's shared activity: pays through the childhood reward ledger and takes `minutes` */
  childActivity: { id: string; minutes: number };
  childPractice: { discipline: string; minutes: number };
  childLesson: { minutes: number };
  smallDay: Record<never, never>;
  newsDay: Record<never, never>;
  grownUp: Record<never, never>;
  grownDay: Record<never, never>;
  assessSit: { approach: string };
  assessmentDay: Record<never, never>;
  /** S2: an ordinary +amount; routine (season limit and ceiling) for an opening life */
  routineRel: { amount: number };
  routineTalk: { event: string };
  /** S2: what this person and the hero shared, kept against their own id; no value = the day it happened */
  remember: { key: string; value?: string };
  forget: { key: string };
  achievement: { id: string };
  material: { id: string; qty?: number };
  weapon: { id: string };                                    // grant a weapon (base or unique template)
  awakenWeapon: { weapon: string };
  // --- Agent F: beasts (§9)
  beast: { id: string; bond?: number };                      // grant a tamed beast (respects party cap)
  egg: { id: string };                                       // id "*" = roll from the region's egg pool
  tame: { beast: string; dcMod?: number };
  beastBond: { amount: number; beast?: string };             // beast "*" = all
  // --- Agent G: standing (§11, §12, §15)
  feat: { id: string };
  title: { id: string };
  nobleRank: { to: string };
  decree: { id: string };
  // --- Agent H: social (§13, §14)
  meetNpc: { npc?: string; role?: string };                  // existing id or generate by role
  apprentice: { npc?: string };
  betray: { npc: string };
  // --- Agent I: academy / guild / contracts (§10, §16, §17)
  enroll: { academy: string };
  credits: { amount: number };
  joinGuild: { guild: string };
  guildRep: { amount: number };
  guildOfficials: { amount: number };
  learnBlueprint: { template: string };
  offerContract: { contract: string };
  // --- Agent J: dungeons (§18)
  enterDungeon: { dungeon: string };
  loot: { table: string; rolls?: number; source?: string };
  // --- Agent K: arena (§19)
  arenaInvite: { bracket?: string };
  // --- Agent L: combat (§3)
  combat: { enemy: string; context?: string; onWin?: Effect[]; onLose?: Effect[]; deadly?: boolean };
  // --- S13 campus life (systems/institutions/term.ts)
  campusExam: { tier: 'merit' | 'pass' | 'scrape' | 'fail' };
  campusRel: { slot: string; amount: number };
  campusEdge: { slot: string; amount: number };
  campusTie: { a: string; b: string; amount: number };
  campusKeep: { id: string };
  campusPrep: { amount: number };
  campusTeach: { track: string; system: string; amount: number };
  campusStrain: { amount: number; res?: 'sanity' | 'health' };
  careerTake: { id: string };
  careerRival: { craft: 'smithing' | 'beasts' | 'research'; act: 'compete' | 'together' | 'share' | 'walk' | 'concede' | 'insist' };
  careerPatron: {};
  careerMark: { craft: 'smithing' | 'beasts' | 'research'; kind: string; diff: number };
  campusCapstone: Record<never, never>;
  /** S14: something that happened after school, remembered on the person (never in flags: a successor would carry it) */
  aftermark: { id: string };
}
export type Effect = { [K in keyof EffectOps]: { op: K } & EffectOps[K] }[keyof EffectOps];

/** Condition leaves. A Cond is an object; all present keys must hold (AND). */
export interface CondLeaves {
  // combinators
  all: Cond[]; any: Cond[]; not: Cond;
  // --- core
  attr: { id: Attr; min?: number; max?: number };
  res: { id: string; min?: number; max?: number; pct?: boolean };
  gold: { min?: number; max?: number };
  meter: { id: string; key?: string; min?: number; max?: number };
  flag: string; notFlag: string; flagIs: { id: string; value: number | boolean | string };
  class: string | string[]; race: string | string[]; lineage: string | string[]; background: string | string[];
  gift: string; flaw: string;
  location: string | string[]; region: string | string[]; locationKind: string | string[]; realm: string;
  service: string;                                           // current location offers a service
  season: string | string[]; time: string | string[];
  age: { min?: number; max?: number };
  /** S1: the activity has not been done today */
  childOpen: string;
  practised: { discipline: string; min: number };
  assessmentOpen: boolean;
  /** S2 (opening-test lives): a child of the opening; what the person spoken to remembers; and their trade */
  openingChild: boolean; knows: { key: string; min?: number; is?: string }; toldBefore: string; guardianTrade: string | string[];
  ageStage: string | string[]; charLevel: { min?: number; max?: number }; family: string | string[]; familyClass: { min?: number; max?: number };
  year: { min?: number; max?: number };
  item: string | { id: string; qty?: number }; itemTag: string;
  stat: { id: string; min?: number; max?: number };          // run statistic (s.stats)
  injury: string;
  unlocked: string;                                          // meta unlock owned
  metaKnown: string;                                         // Phase 12: a world discovery from a past life
  ascension: { min?: number; max?: number };
  rel: { npc: string; min?: number; max?: number };
  chain: { id: string; step?: string | string[] };
  seen: string;                                              // event resolved before in this run
  chance: number;                                            // 0..1, rolled on the run RNG
  status: string;                                            // run status
  // --- systems (owner implements)
  school: { id: string; rank?: number };                     // B
  anySchool: { tier?: number; rank?: number };               // B
  spell: string;                                             // B
  martialLevel: { min?: number; max?: number };              // C
  style: { id: string; rank?: number };                      // C
  alchemyRank: { min?: number };                             // D
  recipe: string;                                            // D
  potion: string | { id: string; qty?: number };             // D (owns potion)
  // paths (roadmap §6.8, §6.21)
  traitClass: { believed?: 'none' | 'divine' | 'profane'; truth?: 'none' | 'divine' | 'profane'; awakened?: boolean }; traitTier: { min: number; awakened?: boolean }; pathDone: string; advancedClass: string;
  smithRank: { min?: number };                               // E
  weaponGrade: string;                                       // E (equipped weapon at least this grade)
  weaponAbility: string;                                     // E
  beast: { id?: string; element?: string; rarity?: string; ability?: string };  // F
  beastCount: { min?: number; max?: number };                // F
  title: string;                                             // G
  feat: string;                                              // G
  nobleRank: { min?: string };                               // G
  relTier: { npc?: string; role?: string; min: string };     // H
  apprentices: { min?: number };                             // H
  enrolled: string | boolean;                                // I
  guild: { id?: string; rank?: number };                     // I
  inDungeon: boolean;                                        // J
  arenaBracket: { min?: string };                            // K
  /** S13: a technique learned at a campus, the path followed there, and how things stand with a student of the year */
  craft: string; campusPath: string; campusRel: { slot: string; min?: number; max?: number }; campusEdge: { slot: string; min: number };
  // --- S14 life after the academy (systems/institutions/alumni.ts)
  alumnus: { academy?: string; how?: 'degree' | 'expelled' | 'withdrew' | 'any'; rank?: 'pass' | 'merit' | 'honours'; path?: string };
  neverSchooled: boolean; familySchooled: boolean; mentored: boolean; mastery: { system?: string; min: number }; openingLife: boolean; renown: { craft: Craft; min: number }; careerRival: { craft: 'smithing' | 'beasts' | 'research'; min?: number; max?: number };
  campusParted: { slot: string; min?: number; max?: number };
  campusFate: { slot: string; is: 'rising' | 'steady' | 'struggling' };
}
export type Cond = { [K in keyof CondLeaves]?: CondLeaves[K] };

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
export const EffectZ = z.custom<Effect>(v => isObj(v) && typeof v.op === 'string', 'effect must be an object with an "op"');
export const CondZ = z.custom<Cond>(v => isObj(v), 'condition must be an object');
const Effects = z.array(EffectZ);

/** Passive modifier, e.g. { target: 'attr:might', add: 1 } or { target: 'xp:school:fire', mul: 1.2 }. */
export const Modifier = z.object({ target: z.string(), add: z.number().optional(), mul: z.number().optional(), cond: CondZ.optional() }).strict();
export type Modifier = z.infer<typeof Modifier>;

// ---------------------------------------------------------------- checks & capabilities
/** Where a check's bonus can come from; the best source the hero has is used. */
export const CheckSource = z.union([
  z.object({ attr: Attr }).strict(),
  z.object({ school: z.string(), minRank: z.number().optional() }).strict(),   // school "*" = best school
  z.object({ martial: z.literal(true) }).strict(),
  z.object({ style: z.string() }).strict(),
  z.object({ alchemy: z.literal(true) }).strict(),
  z.object({ smithing: z.literal(true) }).strict(),
  z.object({ tamer: z.literal(true) }).strict(),
  z.object({ beastAbility: z.string() }).strict(),
  z.object({ itemTag: z.string(), bonus: z.number() }).strict(),
  z.object({ spellTag: z.string(), bonus: z.number() }).strict(),       // knows a spell with this utility tag
  z.object({ techniqueTag: z.string(), bonus: z.number() }).strict(),   // knows a technique with this tag
  z.object({ meter: z.string(), key: z.string().optional(), per: z.number() }).strict(),
]);
export type CheckSource = z.infer<typeof CheckSource>;
export const CheckDef = z.object({
  dc: z.number(),                     // 8 trivial · 14 easy · 18 hard · 24 heroic · 30 legendary
  using: z.array(CheckSource).min(1),
  label: z.string().optional(),
}).strict();
export type CheckDef = z.infer<typeof CheckDef>;

/** A capability a contract/room/puzzle can require, satisfiable by ANY of the hero's power systems. */
export const Capability = z.union([
  z.object({ school: z.string(), rank: z.number() }).strict(),          // school "*" = any school at rank
  z.object({ schoolTier: z.number(), rank: z.number() }).strict(),
  z.object({ martialLevel: z.number() }).strict(),
  z.object({ style: z.string(), rank: z.number() }).strict(),
  z.object({ weaponType: WeaponType, martialLevel: z.number().optional() }).strict(),
  z.object({ alchemyRank: z.number() }).strict(),
  z.object({ smithRank: z.number() }).strict(),
  z.object({ potion: z.string() }).strict(),
  z.object({ itemTag: z.string() }).strict(),
  z.object({ beastAbility: z.string() }).strict(),
  z.object({ weaponAbility: z.string() }).strict(),
  z.object({ spellTag: z.string() }).strict(),
  z.object({ techniqueTag: z.string() }).strict(),
  z.object({ ally: z.object({ role: z.string().optional(), minTier: z.string().optional() }).strict() }).strict(),
  /** any discipline track (roadmap §6.7) at a rank; "*" = the best one */
  z.object({ discipline: z.string(), rank: z.number() }).strict(),
  /** plain ability: an attribute at a minimum (work anyone capable can do) */
  z.object({ attrMin: Attr, min: z.number() }).strict(),
  /** S14: a technique learned at an academy, and a degree held (academy "*" = any) */
  z.object({ craft: z.string() }).strict(),
  z.object({ degree: z.string(), minRank: z.enum(['pass', 'merit', 'honours']).optional() }).strict(),
]);
export type Capability = z.infer<typeof Capability>;
export const Requirement = z.object({ id: Id, label: text, anyOf: z.array(Capability).min(1), optional: z.boolean().optional() }).strict();

// ---------------------------------------------------------------- events
export const Outcome = z.object({
  weight: z.number().optional(), cond: CondZ.optional(), text: text, effects: Effects.default([]),
}).strict();
export type Outcome = z.infer<typeof Outcome>;
export const Choice = z.object({
  id: z.string().optional(),
  text: text,
  /** hidden entirely unless true (used for class/school/beast/title-specific options) */
  show: CondZ.optional(),
  /** visible but disabled unless true */
  enable: CondZ.optional(),
  hint: z.string().optional(),
  /** badge shown on the choice, e.g. "Space", "Swordsman", "Honor" */
  badge: z.string().optional(),
  cost: Effects.optional(),
  check: CheckDef.optional(),
  /** without a check: weighted outcomes. With a check: keyed by result tier. */
  outcomes: z.union([
    z.array(Outcome).min(1),
    z.object({ crit: z.array(Outcome).optional(), success: z.array(Outcome).min(1), partial: z.array(Outcome).optional(), fail: z.array(Outcome).min(1) }).strict(),
  ]),
  /** fatigue key for diminishing returns, if this choice is a repeatable activity */
  fatigue: z.string().optional(),
}).strict();
export type Choice = z.infer<typeof Choice>;
export const NpcSelector = z.object({
  id: z.string().optional(), role: z.string().optional(), faction: z.string().optional(), here: z.boolean().optional(),
  minRel: z.number().optional(), maxRel: z.number().optional(), create: z.boolean().optional(), race: z.string().optional(),
}).strict();
export const EVENT_KINDS = ['combat', 'loot', 'npc', 'relationship', 'rumor', 'crime', 'trap', 'curse', 'blessing', 'merchant', 'recruitment', 'beast', 'egg', 'ingredient', 'material', 'artifact', 'guild', 'arena', 'intrigue', 'calamity', 'class', 'social', 'mystery', 'prologue', 'chain'] as const;
export const Event = z.object({
  id: Id, title: text, text: text,
  /** deck keys this event belongs to: location ids, region ids, "kind:city", "kind:wild", "road", "prologue", "chain", "any", "dungeon:<id>", "court", "guild:<id>", "arena" */
  decks: z.array(z.string()).min(1),
  kind: z.enum(EVENT_KINDS),
  rarity: Rarity.default('common'),
  cond: CondZ.optional(),
  once: z.boolean().optional(),
  /** seasons before it can be drawn again (default 8) */
  cooldown: z.number().optional(),
  npc: NpcSelector.optional(),
  art: ArtRef.optional(),
  /** seven and eight only for the teacher and the Assessment notice, which keep every earlier answer and add ordinary talk (S2, S6) */
  choices: z.array(Choice).min(1).max(8),
}).strict();
export type EventDef = z.infer<typeof Event>;
export const EventChain = z.object({
  id: Id, name: text, desc: text,
  steps: z.array(z.object({ id: Id, desc: text, event: z.string().optional() }).strict()).min(2),
  reward: Effects.optional(),
}).strict();

// ---------------------------------------------------------------- creation
export const PowerSystem = z.object({
  id: Id, name: text, desc: text,
  resource: z.object({ id: Id, name: text, color: z.string(), regenPerSeason: z.number(), regenOnRest: z.number() }).strict(),
  scope: z.enum(['perSchool', 'single', 'perStyle', 'perBeast', 'perDeity']),
  ranks: z.array(text).min(2),
  xpBase: z.number(),
  rankCurve: z.array(z.number()),            // XP multiplier per rank step
  breakthroughAt: z.array(z.number()),       // ranks that need a breakthrough trial to enter
  sources: z.array(z.object({ id: Id, name: text, xp: z.number(), seasonCap: z.number() }).strict()).min(1),
  crossTrainCap: z.number(),                 // max rank for classes whose primary system this isn't
}).strict();
export const Class = z.object({
  id: Id, name: text, desc: text, powerSystem: z.string(), secondary: z.array(z.string()).default([]),
  attrs: z.record(Attr, z.number()),
  resources: z.record(z.string(), z.number()),     // max values: health, stamina, sanity, mana, vigor…
  beastSlots: z.number().int().min(0).max(6),
  strengths: z.array(text), weaknesses: z.array(text),
  startEffects: Effects.default([]),
  winPath: z.string(), titleTrack: z.array(z.string()).default([]),
  crossTrainCaps: z.record(z.string(), z.number()).default({}),
  unlock: z.string().optional(), art: ArtRef.optional(),
}).strict();
export const Lineage = z.object({
  id: Id, name: text, desc: text, attrs: z.record(Attr, z.number()).default({}), affinities: z.record(z.string(), z.number()).default({}),
  beastSlots: z.number().default(0), mods: z.array(Modifier).default([]), art: ArtRef.optional(),
}).strict();
export const Race = z.object({
  id: Id, name: text, desc: text, lifespan: z.number(), attrs: z.record(Attr, z.number()).default({}),
  affinities: z.record(z.string(), z.number()).default({}), beastSlots: z.number().default(0),
  trait: z.object({ name: text, desc: text }).strict(), mods: z.array(Modifier).default([]),
  welcome: z.record(z.string(), z.number()).default({}),  // region/faction id -> -3..3
  lineages: z.array(Lineage).optional(), startEffects: Effects.default([]),
  realm: z.enum(['surface', 'underworld', 'any']).default('surface'), giftRerolls: z.number().default(0),
  unlock: z.string().optional(), art: ArtRef.optional(),
}).strict();
export const Background = z.object({
  id: Id, name: text, desc: text,
  /** S18: how the same circumstances read for a ten-year-old; `desc` tells of an adult past that such a child cannot have had */
  childDesc: text.optional(),
  /** preset = complete bundle (§2.1 mode 1); upbringing = custom-mode part */
  kind: z.enum(['preset', 'upbringing']),
  race: z.string().optional(), lineage: z.string().optional(), class: z.string().optional(), region: z.string().optional(),
  family: z.string().optional(), gift: z.string().optional(),
  cost: z.number().default(0), startEffects: Effects.default([]), mods: z.array(Modifier).default([]),
  unlock: z.string().optional(),
}).strict();
export const FamilyStatus = z.object({ id: Id, name: text, desc: text, socialClass: z.number().int(), cost: z.number(), startEffects: Effects.default([]) }).strict();
export const Gift = z.object({ id: Id, name: text, desc: text, cost: z.number(), mods: z.array(Modifier).default([]), startEffects: Effects.default([]), unlock: z.string().optional() }).strict();
export const Flaw = z.object({ id: Id, name: text, desc: text, refund: z.number(), mods: z.array(Modifier).default([]), startEffects: Effects.default([]) }).strict();

// ---------------------------------------------------------------- magic & martial
export const SPELL_KINDS = ['damage', 'heal', 'shield', 'control', 'drain', 'dot', 'summon', 'buff', 'debuff', 'utility'] as const;
export const School = z.object({
  id: Id, name: text, tier: z.number().int().min(1).max(5), desc: text, element: Element, color: z.string(), color2: z.string(),
  adjacent: z.array(z.string()), grantedBy: CondZ.optional(),
  /** only learnable through grantedBy (e.g. Dragon), never by adjacency */
  exclusive: z.boolean().default(false),
  backlash: z.array(Outcome).default([]),
}).strict();
export const Spell = z.object({
  id: Id, school: z.string(), rank: z.number().int().min(1).max(7), name: text, desc: text,
  kind: z.enum(SPELL_KINDS), cost: z.number(), power: z.number(),
  utility: z.object({ desc: text, tag: z.string() }).strict().optional(),  // tag usable by Choice.show / Capability.spellTag
  /** lost knowledge: never learned by rank, only granted (a rare tome, a mentor, a ruin) */
  lost: z.boolean().default(false),
}).strict();
export const MartialStyle = z.object({
  id: Id, name: text, weapon: WeaponType, desc: text, honorMin: z.number().optional(), dishonorable: z.boolean().default(false),
  focus: z.enum(['counter', 'defense', 'speed', 'aggression', 'assassination', 'balanced', 'ranged', 'power']),
}).strict();
export const Technique = z.object({
  id: Id, style: z.string(), rank: z.number().int().min(1).max(5), name: text, desc: text,
  kind: z.enum(SPELL_KINDS), vigor: z.number(), power: z.number(), dishonorable: z.boolean().default(false),
  utility: z.object({ desc: text, tag: z.string() }).strict().optional(),
}).strict();

// ---------------------------------------------------------------- alchemy
export const ALCHEMY_PROPS = ['heat', 'cold', 'vital', 'toxic', 'lunar', 'solar', 'volatile', 'calm', 'arcane', 'earthen', 'beast', 'spirit'] as const;
export const Ingredient = z.object({
  id: Id, name: text, desc: text, props: z.record(z.enum(ALCHEMY_PROPS), z.number()), rarity: Rarity, value: z.number(),
  toxicity: z.number().default(0), regions: z.array(z.string()).default([]), seasons: z.array(Season).default([]), art: ArtRef.optional(),
}).strict();
export const Potion = z.object({
  id: Id, name: text, desc: text, kind: z.enum(['healing', 'stamina', 'mana', 'vigor', 'buff', 'poison', 'bomb', 'antidote', 'beast', 'mutagen', 'utility', 'transmutation']),
  effects: Effects.default([]), toxicity: z.number(), value: z.number(), rarity: Rarity, illegal: z.boolean().default(false),
  tags: z.array(z.string()).default([]), art: ArtRef.optional(),
}).strict();
export const Recipe = z.object({
  id: Id, name: text, product: z.string(), qty: z.number().default(1), minRank: z.number().int().min(0),
  inputs: z.array(z.union([z.object({ ingredient: z.string(), qty: z.number() }).strict(), z.object({ prop: z.enum(ALCHEMY_PROPS), min: z.number() }).strict()])).min(1),
  discoverable: z.boolean().default(true), slots: z.number().default(1), dc: z.number(),
}).strict();

// ---------------------------------------------------------------- smithing & gear
export const Material = z.object({
  id: Id, name: text, tier: z.number().int().min(1).max(7), desc: text, minRank: z.number().int(), forgeLevel: z.number().int(),
  value: z.number(), props: z.record(z.string(), z.number()).default({}), art: ArtRef.optional(),
}).strict();
export const WeaponAbility = z.object({
  id: Id, name: text, desc: text, rarity: Rarity, mods: z.array(Modifier).default([]),
  catalysts: z.array(z.string()).default([]),   // catalyst tags that bias this ability when forging
  tag: z.string().optional(),
}).strict();
export const Weapon = z.object({
  id: Id, name: text, desc: text, type: WeaponType, grade: WeaponGrade, material: z.string().optional(),
  power: z.number(), abilities: z.array(z.string()).default([]), value: z.number(), magical: z.boolean().default(false),
  /** what wielding it does beyond its power: trade-offs and drawbacks, so builds differ (roadmap §6.15) */
  mods: z.array(Modifier).default([]), requires: z.object({ attr: Attr, min: z.number() }).strict().optional(), set: z.string().optional(),
  rarity: Rarity.optional(),
  ancient: z.object({
    lore: text, dormant: z.boolean(), awaken: z.object({ desc: text, cond: CondZ.optional() }).strict(),
    sentient: z.object({ morality: z.number(), honor: z.number().optional(), agenda: text, loyalty: z.number() }).strict().optional(),
  }).strict().optional(),
  art: ArtRef.optional(),
}).strict();
export const Armor = z.object({
  id: Id, name: text, desc: text, slot: z.enum(ARMOR_SLOTS), grade: WeaponGrade, material: z.string().optional(),
  defense: z.number(), abilities: z.array(z.string()).default([]), value: z.number(), art: ArtRef.optional(),
  mods: z.array(Modifier).default([]), requires: z.object({ attr: Attr, min: z.number() }).strict().optional(), set: z.string().optional(),
  rarity: Rarity.optional(),
}).strict();
/** A set of gear: wearing `count` pieces grants the bonus mods (roadmap §6.15). */
export const ItemSet = z.object({
  id: Id, name: text, desc: text, bonuses: z.array(z.object({ count: z.number().int().min(2), mods: z.array(Modifier).min(1), desc: text }).strict()).min(1),
}).strict();
export const Item = z.object({
  id: Id, name: text, desc: text, kind: z.enum(['consumable', 'tool', 'tome', 'manual', 'key', 'food', 'trade', 'gem', 'catalyst', 'supply', 'misc']),
  value: z.number(), rarity: Rarity.default('common'), effects: Effects.default([]), tags: z.array(z.string()).default([]),
  mods: z.array(Modifier).default([]), stack: z.boolean().default(true), illegal: z.boolean().default(false), art: ArtRef.optional(),
  /** tomes and blueprints: studying it (study_tome) takes time and a check, keeps the book, and applies these once */
  study: z.object({ days: z.number().default(7), dc: z.number().default(12), effects: Effects.min(1), subject: z.string().optional() }).strict().optional(),
}).strict();
export const Artifact = z.object({
  id: Id, name: text, desc: text, lore: text, rarity: Rarity, mods: z.array(Modifier).default([]), tags: z.array(z.string()).default([]),
  effectsOnGain: Effects.default([]), realm: z.enum(['surface', 'underworld', 'any']).default('any'), art: ArtRef.optional(),
}).strict();

// ---------------------------------------------------------------- beasts
export const Beast = z.object({
  id: Id, name: text, desc: text, rarity: BeastRarity, element: Element,
  stats: z.object({ hp: z.number(), atk: z.number(), def: z.number(), spd: z.number() }).strict(),
  abilities: z.array(z.object({ id: Id, name: text, desc: text, combat: z.boolean(), utility: z.string().optional() }).strict()),
  /**
   * How this species bonds (roadmap Phase 6): from bond 2 up, each step needs shared experiences of these kinds
   * (cumulative count per step, e.g. { combat: 2 } = 2 at bond 2→3, 4 at 3→4, 6 at 4→5). `likes` grow the bond faster.
   * A ritual can be tied to a season and a region. Species without this field derive a path from their nature.
   */
  bonding: z.object({
    needs: z.record(z.enum(['combat', 'habitat', 'element', 'trust', 'ritual', 'travel']), z.number()),
    likes: z.array(z.enum(['combat', 'habitat', 'element', 'trust', 'ritual', 'travel'])).default([]),
    ritual: z.object({ season: z.enum(SEASONS).optional(), region: z.string().optional(), text: text.optional() }).strict().optional(),
  }).strict().optional(),
  tame: z.object({ dc: z.number(), affinity: z.array(z.string()).default([]), items: z.array(z.string()).default([]), chain: z.string().optional() }).strict(),
  evolutions: z.array(z.object({ to: z.string(), bond: z.number().int().min(1).max(5), cond: CondZ.optional() }).strict()).default([]),
  keystone: z.boolean().default(false), illegalIn: z.array(z.string()).default([]), habitats: z.array(z.string()).default([]),
  art: ArtRef.optional(),
}).strict();
export const Egg = z.object({
  id: Id, name: text, desc: text, rarity: BeastRarity, value: z.number(),
  hatches: z.array(z.object({ beast: z.string(), weight: z.number(), cond: CondZ.optional() }).strict()).min(1),
  incubation: z.object({ seasons: z.number(), needs: z.array(z.enum(['heat', 'cold', 'mana', 'moonlight', 'darkness', 'water', 'song'])) }).strict(),
  art: ArtRef.optional(),
}).strict();

// ---------------------------------------------------------------- organizations & work
export const Guild = z.object({
  id: Id, name: text, desc: text, region: z.string().optional(), hostileTo: z.array(z.string()).default([]), joinCond: CondZ.optional(),
  // any number of ranks (roadmap Phase 5): the Adventurers' Guild runs F to S, other organisations differ
  ranks: z.array(z.object({ name: text, dues: z.number(), perks: z.array(text), trial: z.string().optional(), mods: z.array(Modifier).default([]),
    /** gold paid on reaching this rank */
    reward: z.number().optional() }).strict()).min(2).max(12),
  services: z.array(z.string()).default([]), art: ArtRef.optional(),
  /** registration evaluates applicants and may place them above the first rank */
  evaluation: z.boolean().default(false),
  /** special assignments (missions) this organisation hands out; empty = generic guild business */
  assignments: z.array(z.object({ id: Id, name: text, using: z.array(z.string()), combat: z.boolean().default(false) }).strict()).default([]),
  /** members must serve (a guild contract or assignment) every `every` seasons, or lose `penalty` standing */
  obligation: z.object({ every: z.number(), penalty: z.number() }).strict().optional(),
}).strict();
export const CONTRACT_TYPES = ['escort', 'hunt', 'investigate', 'enchant', 'heal', 'ward', 'smuggle', 'assassinate', 'diplomacy', 'research', 'delve', 'capture', 'tutor', 'court', 'forge', 'supply', 'bodyguard', 'arena_fix', 'labor'] as const;
export const Contract = z.object({
  id: Id, title: text, desc: text, type: z.enum(CONTRACT_TYPES), locations: z.array(z.string()).default([]), cond: CondZ.optional(),
  requirements: z.array(Requirement).default([]), dc: z.number(), slots: z.number(), pay: z.number(), risk: z.number().min(0).max(5),
  guild: z.string().optional(), minGuildRank: z.number().optional(), illegal: z.boolean().default(false),
  /** S14: specialist work that is only ever offered to someone, never posted on a board */
  byOffer: z.boolean().optional(),
  outcomes: z.object({ crit: Effects.optional(), success: Effects, partial: Effects.optional(), fail: Effects }).strict(),
  abandon: Effects.default([]),
}).strict();
export const Academy = z.object({
  id: Id, name: text, desc: text, type: z.enum(['magic', 'martial', 'alchemy', 'smithing', 'beast', 'faith', 'general']), location: z.string(),
  tier: z.number().int().min(1).max(5), examDc: z.number(), creditsToGraduate: z.number(),
  courses: z.array(z.object({ id: Id, name: text, credits: z.number(), slots: z.number(), gains: Effects, examDc: z.number().optional() }).strict()).min(1),
  clubs: z.array(z.string()).default([]), capstone: z.string().optional(),
}).strict();

// ---------------------------------------------------------------- campus life (S13): the lived layer of one academy
const CampusPath = z.enum(['scholarship', 'remembrancers', 'archivists']);
export const Campus = z.object({
  id: Id, name: text,
  paths: z.array(z.object({ id: CampusPath, name: text, desc: text, door: z.string().optional() }).strict()).length(3),
  /** two parts each; a part is paid once in a life. `teach` is the discipline taught, under the study limits */
  courses: z.array(z.object({ id: Id, name: text, path: z.union([z.literal('core'), CampusPath]), desc: text,
    teach: z.object({ track: z.string(), system: z.string(), amount: z.number() }).strict(),
    /** school opened on passing the first part */
    school: z.string().optional(), exam: Id, craft: Id }).strict()).min(1),
  crafts: z.array(z.object({ id: Id, name: text, desc: text }).strict()),
  students: z.array(z.object({ slot: Id, name: text, race: z.string(), /** years older (or younger) than the player */ age: z.number().int().min(-2).max(2),
    roommate: z.boolean().optional(), path: CampusPath, desc: text, ambition: text, strength: text, weakness: text, home: text, personality: z.array(z.string()),
    after: z.object({ role: z.string(), location: z.string(), note: text }).strict() }).strict()).min(6).max(8),
  pursuits: z.array(z.object({ id: Id, name: text, desc: text }).strict()),
  /** when a scene may come up; the scene itself is an ordinary event. Met `slot` is bound as its person. */
  scenes: z.array(z.object({ event: Id, when: z.enum(['term', 'break', 'home']), pursuit: Id.optional(), path: CampusPath.optional(), slot: Id.optional(),
    year: z.tuple([z.number().int().min(1).max(4), z.number().int().min(1).max(4)]).optional(), term: z.number().int().min(0).max(2).optional(), after: Id.optional(), weight: z.number().positive().optional(),
    /** only when a newcomer holds the place (a later generation): the scene names nobody and borrows nobody’s history */
    newcomer: z.boolean().optional() }).strict()),
  keepsakes: z.array(z.object({ id: Id, name: text, text: text }).strict()),
}).strict();

// ---------------------------------------------------------------- life after the academy (S14)
/** An experience of adult life that follows from how someone learned their craft. Met at most once in a life. */
export const Aftermath = z.object({
  id: Id, event: Id, when: CondZ.optional(),
  /** whole years since leaving school (or, for those who never went, since coming of age) */
  years: z.tuple([z.number().min(0), z.number().min(0)]).optional(),
  /** brings in a student of the year; without `bond: false` they come only if there is regard or rivalry left */
  person: Id.optional(), academy: Id.optional(), bond: z.boolean().optional(), newcomer: z.boolean().optional(),
  /** follows something marked earlier, this many seasons after it */
  since: z.object({ mark: Id, seasons: z.tuple([z.number().int().min(0), z.number().int().min(0)]) }).strict().optional(),
  weight: z.number().positive().optional(),
}).strict();

// ---------------------------------------------------------------- professional work (S15)
export const CRAFTS = ['smithing', 'beasts', 'research', 'magic', 'martial', 'alchemy', 'faith', 'exploration'] as const;
export type Craft = (typeof CRAFTS)[number];
const Commission = z.object({ item: z.enum(['weapon', 'armor']), grade: z.enum(WEAPON_GRADES), superb: z.boolean().optional(), material: Id.optional(), supplies: z.boolean().optional(),
  /** so that a trinket does not answer a request for a coat */
  minValue: z.number().int().positive().optional(),
  /** weapon types or armour slots that answer the ask */
  kinds: z.array(z.string()).optional() }).strict();
const AnimalCase = z.object({ animal: text, temper: z.enum(['wary', 'fierce', 'grieving']), need: z.number().int().min(2).max(10), dc: z.number().int(), good: text, bad: text }).strict();
const Inquiry = z.object({
  /** S17.1: a question nobody has answered: its solving is remembered apart from ordinary client work */
  original: z.boolean().optional(),
  question: text,
  leads: z.array(z.object({ id: Id, label: text, how: z.enum(['archive', 'field', 'witness', 'trial']), dc: z.number().int(), found: text }).strict()).min(2).max(4),
  answers: z.array(z.object({ id: Id, label: text, sound: z.boolean(), text }).strict()).min(2).max(3),
}).strict();
export const Opportunity = z.object({
  id: Id, event: Id, craft: z.enum(CRAFTS), when: CondZ.optional(),
  /** how hard the job is, for the record it leaves */
  diff: z.number().int().min(0).max(6),
  pay: z.number().int().min(0).default(0),
  /** what kind of person asks (chosen from those already here, else someone new) */
  role: z.string().default('client'),
  /** S16: a scene with a person from the hero's working life rather than a piece of work */
  with: z.enum(['client', 'contact', 'rival', 'patron']).optional(),
  /** asked only by somebody the hero has already done good work for */
  returning: z.boolean().optional(),
  /** seasons before it can come again; without it, once in a life */
  cooldown: z.number().int().positive().optional(), weight: z.number().positive().optional(),
  commission: Commission.optional(), case: AnimalCase.optional(), inquiry: Inquiry.optional(),
}).strict();

// ---------------------------------------------------------------- dungeons & arena
export const Enemy = z.object({
  id: Id, name: text, desc: text, level: z.number(), element: Element.default('none'),
  stats: z.object({ hp: z.number(), atk: z.number(), def: z.number(), spd: z.number() }).strict(),
  weak: z.array(z.string()).default([]), resist: z.array(z.string()).default([]), named: z.boolean().default(false),
  loot: z.string().optional(), evil: z.boolean().default(false), art: ArtRef.optional(),
  /** monster ecology (roadmap §6.20): where it lives (dungeon themes, room tags, region ids), how often it turns up */
  habitats: z.array(z.string()).default([]), behaviour: z.enum(['solitary', 'pack', 'territorial', 'ambush', 'swarm']).default('solitary'),
  /** a rare variant of another enemy: picked with weight `rarity` (base enemies weigh 1) */
  variantOf: z.string().optional(), rarity: z.number().min(0).default(1),
  /** false: only ever met where something asks for it by name (a sparring partner), never drawn by chance */
  roaming: z.boolean().default(true),
}).strict();
/**
 * Loot tables (roadmap §6.15): explicit weights (probability = weight / total), optional quantity ranges and
 * conditions, a uniqueness guard (an entry naming a unique artifact is skipped once that artifact is claimed), and
 * pity counters for chase rewards (never on unique entries). `saved` tables are rolled once per source and kept.
 */
export const LootTable = z.object({
  id: Id, saved: z.boolean().default(false),
  entries: z.array(z.object({ weight: z.number(), effects: Effects, qty: z.tuple([z.number().int(), z.number().int()]).optional(), cond: CondZ.optional(),
    unique: z.string().optional(), pity: z.number().int().min(2).optional() }).strict()).min(1),
}).strict();
export const DUNGEON_ROOMS = ['combat', 'elite', 'trap', 'puzzle', 'treasure', 'shrine', 'merchant', 'rest', 'secret', 'event', 'boss'] as const;
export const DungeonRoom = z.object({
  id: Id, kind: z.enum(DUNGEON_ROOMS), title: text, text: text, themes: z.array(z.string()).default([]),
  minTier: z.number().int().min(1).max(6).default(1), maxTier: z.number().int().min(1).max(6).default(6),
  /** combat/elite/boss/rest/merchant rooms get built-in choices, so this may be empty */
  choices: z.array(Choice).default([]), requirement: Requirement.optional(),
}).strict();
export const Dungeon = z.object({
  id: Id, name: text, desc: text, tier: z.number().int().min(1).max(6), theme: text, floors: z.number().int().min(1),
  modifiers: z.array(z.enum(['darkness', 'poison_air', 'anti_magic', 'beast_nest', 'flooded', 'cursed', 'cold', 'heat'])).default([]),
  location: z.string(), discovery: z.enum(['always', 'rumor', 'chain', 'hidden']), cond: CondZ.optional(),
  roomTags: z.array(z.string()).default([]), boss: z.string(), loot: z.string(), firstClearFeat: z.string().optional(),
  /** roadmap §6.14: what kind of place this is, and how it refills */
  category: z.enum(['lair', 'story', 'ancient', 'boss', 'hidden', 'mythical']).default('story'),
  /** repeatable: refills every visit (with a repeat modifier); seasonal: refills each year; once: emptied for good */
  reset: z.enum(['repeatable', 'seasonal', 'once']).default('repeatable'),
  /** hidden dungeons: the base chance per exploration of finding it unaided, and what must hold first */
  hidden: z.object({ chance: z.number().min(0).max(1).default(0.01), needs: CondZ.optional(), clue: text }).strict().optional(),
  /** granted the first time it is cleared, never again (any life in this save) */
  firstClear: Effects.default([]),
}).strict();
export const ArenaFighter = z.object({
  id: Id, name: text, desc: text, race: z.string(), class: z.string(), bracket: z.enum(['bronze', 'silver', 'gold', 'champion']),
  stats: z.object({ hp: z.number(), atk: z.number(), def: z.number(), spd: z.number() }).strict(), style: z.string().optional(),
  traits: z.array(z.string()).default([]), honor: z.number().default(0), art: ArtRef.optional(),
}).strict();
export const ArenaEvent = z.object({
  id: Id, name: text, desc: text, type: z.enum(['duel', 'team', 'pit', 'champion', 'death', 'exhibition', 'special', 'tournament']),
  bracket: z.enum(['bronze', 'silver', 'gold', 'champion']).optional(), cond: CondZ.optional(), rewards: Effects.default([]),
}).strict();

// ---------------------------------------------------------------- standing
export const Meter = z.object({
  id: Id, name: text, desc: text,
  scope: z.enum(['global', 'keyed']), keyKind: z.enum(['region', 'faction', 'deity', 'guild']).optional(),
  min: z.number(), max: z.number(), start: z.number(),
  /** ladders are integer steps with labels (Noble Rank, Social Class, Guild Rank) */
  ladder: z.array(text).optional(),
  decay: z.object({ perSeason: z.number(), toward: z.number() }).strict().optional(),
  thresholds: z.array(z.object({ at: z.number(), label: text, desc: text }).strict()).default([]),
  spendable: z.boolean().default(false),
  hidden: z.boolean().default(false),
  sources: z.array(text).min(2), uses: z.array(text).min(2), tension: text,   // §1: every meter needs these
}).strict();
export const Feat = z.object({
  id: Id, name: text, desc: text, tier: z.enum(['minor', 'notable', 'great', 'legendary']),
  /** granted automatically when this holds (checked after actions); omit for effect-granted feats */
  trigger: CondZ.optional(), rewards: Effects.default([]), hidden: z.boolean().default(false), legacy: z.number().default(0),
}).strict();
export const Title = z.object({
  id: Id, name: text, desc: text, track: z.string(), order: z.number(),
  req: z.object({ fame: z.number().optional(), feats: z.array(z.object({ tier: z.enum(['minor', 'notable', 'great', 'legendary']), count: z.number() }).strict()).default([]), cond: CondZ.optional() }).strict(),
  mods: z.array(Modifier).default([]), unlocks: z.array(text).default([]),
}).strict();
export const NobleRank = z.object({
  id: Id, name: text, order: z.number().int(), desc: text, influence: z.number(), tax: z.number(),
  obligations: z.array(text), threatDeck: z.string().optional(), cond: CondZ.optional(), cost: Effects.default([]),
}).strict();
export const Faction = z.object({ id: Id, name: text, desc: text, region: z.string().optional(), rivals: z.array(z.string()).default([]), values: z.array(z.string()).default([]) }).strict();
export const Deity = z.object({
  id: Id, name: text, domain: text, desc: text, tenets: z.array(text), favoredSchools: z.array(z.string()).default([]),
  forbidden: z.array(text).default([]), rivals: z.array(z.string()).default([]),
  blessings: z.array(z.object({ piety: z.number(), name: text, mods: z.array(Modifier).default([]) }).strict()).default([]),
}).strict();
export const Decree = z.object({ id: Id, name: text, desc: text, effects: Effects, mods: z.array(Modifier).default([]), cond: CondZ.optional() }).strict();

// ---------------------------------------------------------------- people & places
export const RELATION_TIERS = ['nemesis', 'enemy', 'rival', 'disliked', 'wary', 'stranger', 'acquaintance', 'friend', 'close_friend', 'confidant', 'sworn_ally'] as const;
export const NPC = z.object({
  id: Id, name: text, desc: text, race: z.string(), class: z.string().optional(), role: z.string(), location: z.string(),
  faction: z.string().optional(), values: z.array(z.string()).default([]),   // meter ids this NPC cares about (§13)
  personality: z.array(z.string()).default([]), morality: z.number().default(0), honor: z.number().default(0),
  skills: z.record(z.string(), z.number()).default({}),                    // e.g. { "school:fire": 4, martial: 6, smith: 5 }
  startRel: z.number().default(0), likes: z.array(z.string()).default([]), events: z.array(z.string()).default([]),
  essential: z.boolean().default(false), art: ArtRef.optional(),
}).strict();
export const Region = z.object({
  id: Id, name: text, desc: text, realm: z.enum(['surface', 'underworld']), wealth: z.number().int().min(1).max(5),
  factions: z.array(z.string()).default([]), deity: z.string().optional(),
  laws: z.object({ gambling: z.boolean().default(true), necromancy: z.boolean().default(false), transmutation: z.boolean().default(true), illegalBeasts: z.array(z.string()).default([]) }).strict().default({}),
  eggPool: z.array(z.string()).default([]), ingredientPool: z.array(z.string()).default([]),
}).strict();
export const Location = z.object({
  id: Id, name: text, desc: text, region: z.string(), kind: z.enum(['city', 'town', 'wild', 'dungeon', 'special']), tier: z.number().int().min(1).max(5),
  /** neighbour id -> travel cost in time slots */
  connections: z.record(z.string(), z.number()),
  services: z.array(z.string()).default([]),      // "market", "arena", "forge", "court", "temple:<deity>", "guild:<id>", "academy:<id>", "inn"
  decks: z.array(z.string()).default([]),         // extra deck keys drawn here
  danger: z.number().min(0).max(5), hidden: z.boolean().default(false), travelCond: CondZ.optional(),
  art: z.object({ scene: z.string().optional() }).strict().optional(),
}).strict();
export const Injury = z.object({ id: Id, name: text, desc: text, mods: z.array(Modifier).default([]), cure: z.string().optional(), permanent: z.boolean().default(true) }).strict();
export const WinPath = z.object({ id: Id, name: text, desc: text, legacy: z.number(), class: z.string().optional() }).strict();
export const MetaUnlock = z.object({
  id: Id, name: text, desc: text, cost: z.number(),
  kind: z.enum(['class', 'race', 'lineage', 'background', 'relic', 'reroll', 'region', 'guild', 'egg', 'weapon', 'recipe', 'codex', 'ascension', 'mode', 'advancedClass']),
  target: z.string().optional(), requires: z.array(z.string()).default([]),
}).strict();

// ---------------------------------------------------------------- achievements and discovery chains (roadmap §6.24)
/** What an accomplishment opens for later lives: unlocks granted outright, unlocks revealed (buyable for Legacy) and
 *  world discoveries (meta tags seeded into every later life as `meta:<tag>` flags). */
const MetaGains = {
  grants: z.array(z.string()).default([]), reveals: z.array(z.string()).default([]), world: z.array(z.string()).default([]),
};
export const Achievement = z.object({
  id: Id, name: text, desc: text,
  /** hidden achievements show as unknown until earned */
  hidden: z.boolean().default(false),
  /** checked on the life's final state */
  cond: CondZ.optional(),
  /** progress across lives: the sum of this run stat over every recorded life must reach `target` */
  progress: z.object({ stat: z.string(), target: z.number().positive() }).strict().optional(),
  ...MetaGains,
}).strict();
export const DiscoveryChain = z.object({
  id: Id, name: text, desc: text,
  /** steps in order; a life completes at most one step, so a chain always spans several lives */
  steps: z.array(z.object({ id: Id, name: text, text, cond: CondZ, ...MetaGains }).strict()).min(2),
}).strict();

// ---------------------------------------------------------------- innate traits, paths and advanced classes (roadmap §6.8, §6.21)
export const TRAIT_CLASSES = ['none', 'divine', 'profane'] as const;
export const InnateTrait = z.object({
  id: Id, name: text, desc: text, kind: z.enum(['eyes', 'birthmark', 'blood', 'voice', 'other']),
  /** 1 ordinary … 5 legendary, 6 divine or profane */
  tier: z.number().int().min(1).max(6),
  nature: z.enum(['cosmetic', 'weak', 'dormant', 'misunderstood', 'harmful', 'potent']),
  /** what it really is, and what people (and the character) take it to be: the two can differ */
  truth: z.enum(TRAIT_CLASSES).default('none'), apparent: z.enum(TRAIT_CLASSES).optional(),
  /** birth weight (relative); rarer tiers weigh far less */
  weight: z.number().min(0),
  /** effects once awakened (harmful traits carry their cost here too) */
  mods: z.array(Modifier).default([]), awakenText: text,
  /** when it can wake: an age window, and what can wake it */
  awaken: z.object({ minAge: z.number().int().default(8), maxAge: z.number().int().default(60), triggers: z.array(z.enum(['training', 'stress', 'mentor', 'event', 'age'])).min(1), chance: z.number().min(0).max(1) }).strict(),
  /** chance an apprentice or child of the bearer carries it too */
  heredity: z.number().min(0).max(1).default(0.1),
}).strict();
export const Path = z.object({
  id: Id, name: text, desc: text, kind: z.enum(TRAIT_CLASSES),
  /** who may walk it: a trait believed or known to be of this kind, or any condition */
  requires: CondZ.optional(), requiresText: text,
  mentor: z.object({ name: text, role: text, where: z.string() }).strict(), order: text, relic: z.string().optional(),
  trials: z.array(z.object({ name: text, desc: text, dc: z.number().int(), using: z.array(z.enum(['intellect', 'willpower', 'charisma', 'agility', 'luck', 'might'])).min(1), where: z.string().optional() }).strict()).min(1),
  transformation: z.object({ name: text, desc: text, mods: z.array(Modifier).default([]) }).strict(),
  /** walking this path tells you what your mark really is */
  reveals: z.boolean().default(false),
}).strict();
export const AdvancedClass = z.object({
  id: Id, name: text, desc: text, kind: z.enum(['hybrid', 'specialised', 'hidden']),
  /** in-life qualifications (always required); a meta unlock only makes rare ones possible */
  requires: CondZ, requiresText: text, metaUnlock: z.string().optional(),
  /** its own mechanic: a combat technique with a distinct effect, and lasting modifiers */
  technique: z.object({ name: text, desc: text, kind: z.enum(['attack', 'defend', 'heal', 'buff', 'debuff', 'control']), power: z.number(), mechanic: z.string(), cost: Effects.default([]) }).strict(),
  mods: z.array(Modifier).default([]),
}).strict();

// ---------------------------------------------------------------- merchants and businesses (roadmap §6.17, §6.18)
export const MERCHANT_TYPES = ['general_store', 'bookshop', 'magical_merchant', 'weapon_merchant', 'blacksmith', 'alchemy_shop', 'rare_materials', 'beast_specialist', 'specialty_equipment'] as const;
export const StockKind = z.enum(['item', 'weapon', 'ingredient', 'material', 'potion', 'egg']);
export const Merchant = z.object({
  id: Id, name: text, desc: text, type: z.enum(MERCHANT_TYPES), level: z.number().int().min(1).max(5),
  /** where they trade; travelling merchants walk `route` instead, one stop per season */
  location: z.string().optional(), route: z.array(z.string()).optional(),
  /** finite stock: each line refills to `qty` every `restock` seasons */
  stock: z.array(z.object({ kind: StockKind, id: z.string(), qty: z.number().int().min(1), price: z.number().optional() }).strict()).min(1),
  restock: z.number().int().min(1).default(4),
  /** who they will deal with at all (reputation, guild, a discovery) */
  requires: CondZ.optional(), affiliation: z.string().optional(),
}).strict();
export const BusinessType = z.object({
  id: Id, name: text, desc: text,
  /** the owner's skill that drives quality: a progress track key (any of), or [] for none */
  skills: z.array(z.string()).default([]), minRank: z.number().int().min(0).default(0),
  cost: z.number(), upkeep: z.number(), base: z.number(), staffMax: z.number().int().min(0), wage: z.number(),
  kinds: z.array(z.enum(['city', 'town'])).default(['city', 'town']), service: z.string().optional(),
  upgrades: z.array(z.object({ id: z.string(), name: text, cost: z.number(), income: z.number().default(1), quality: z.number().default(0), staff: z.number().int().default(0) }).strict()).default([]),
  /** run by another system (apothecary shelves, the lineage institution); the business adds management on top */
  legacy: z.enum(['apothecary', 'institution']).optional(),
}).strict();

// ---------------------------------------------------------------- ancient history and folklore (roadmap §6.13)
export const LORE_DOMAINS = ['magic', 'martial', 'alchemy', 'smithing', 'bonding'] as const;
export const HistoricalFigure = z.object({
  id: Id, name: text, era: text, identity: text, desc: text, powers: z.array(text).min(1), significance: text,
  /** the power they reached: the ceiling a living character can aspire to (1-10) */
  ceiling: z.number().int().min(1).max(10), domain: z.enum(LORE_DOMAINS),
}).strict();
export const AncientSystem = z.object({
  id: Id, name: text, domain: z.enum(LORE_DOMAINS), philosophy: text, desc: text,
  /** what a character must have before its knowledge makes sense to them */
  requires: CondZ.optional(), requiresText: text,
}).strict();
export const Folktale = z.object({
  id: Id, name: text, region: z.string(), tale: text,
  /** how much of the tale is true: exaggerated tales still lead somewhere, false ones lead nowhere */
  truth: z.enum(['true', 'exaggerated', 'false']), figure: z.string().optional(),
  steps: z.array(z.object({
    location: z.string(), desc: text, dc: z.number().int(), clue: text,
    using: z.array(z.enum(['intellect', 'willpower', 'charisma', 'agility', 'luck', 'might'])).default(['intellect']),
  }).strict()).min(1),
  /** the site it leads to (a hidden dungeon or location), revealed by the last step */
  site: z.string().optional(),
  /** knowledge recovered at the end (an ancient system id) and any other effects */
  knowledge: z.string().optional(), reward: Effects.default([]), falseText: text.optional(),
}).strict();
export const COMBO_MECHANICS = ['drain', 'echo', 'ward', 'pierce', 'bind', 'surge'] as const;
export const AncientCombination = z.object({
  id: Id, name: text, desc: text, ancient: z.string(),
  /** the modern half: a known spell, technique, recipe, school or style (any condition) */
  modern: CondZ, modernText: text,
  /** a mechanic neither parent has, applied in combat when used */
  mechanic: z.enum(COMBO_MECHANICS), kind: z.enum(['attack', 'defend', 'heal', 'buff', 'debuff', 'control']),
  power: z.number(), cost: Effects.default([]), days: z.number().int().min(1).default(10), dc: z.number().int().default(14),
}).strict();

// ---------------------------------------------------------------- spatial layer (maps, facilities, presence)
/** One character per tile; `marks` give letters their meaning (doors, exits, spawns, anchors, facilities, signs). */
export const Facing = z.enum(['n', 's', 'e', 'w']);
const Ch = z.string().length(1);
export const Tileset = z.object({
  id: Id, name: text,
  /** the tile drawn under a mark (floor/grass/path); must be a key of `tiles` */
  base: Ch,
  tiles: z.record(Ch, z.object({
    kind: z.string(), solid: z.boolean().default(false), color: z.string(),
    /** a hint to the placeholder renderer (no art yet): 'dots', 'lines', 'roof', 'tree', 'water', 'plank'... */
    detail: z.string().optional(),
  }).strict()),
}).strict();
export const MapMark = z.discriminatedUnion('type', [
  /** walking onto it warps to `to.door` on `to.map`, arriving one tile `arrive` of that door, facing `arrive` */
  z.object({ type: z.literal('door'), id: Id, to: z.object({ map: Id, door: Id }).strict(), arrive: Facing }).strict(),
  /** a gate onto a route: walking onto it offers the existing `travel` action to `travel` */
  z.object({ type: z.literal('exit'), id: Id, travel: Id, arrive: Facing }).strict(),
  z.object({ type: z.literal('spawn'), id: Id }).strict(),
  /** where an NPC can stand; `presence` routines name anchors */
  z.object({ type: z.literal('anchor'), id: Id, tags: z.array(z.string()).default([]) }).strict(),
  /** an object or counter: solid, used from an adjacent tile facing it; opens the actions of `facility` */
  z.object({ type: z.literal('facility'), id: Id, facility: Id, label: text.optional() }).strict(),
  z.object({ type: z.literal('sign'), id: Id, text }).strict(),
  /** something to look at: solid. A story system may offer a short scene for it (`registerLookProvider`); for anyone else it reads `text` like a sign */
  z.object({ type: z.literal('look'), id: Id, text }).strict(),
]);
const MapKind = z.enum(['settlement', 'interior', 'route', 'wild', 'dungeonRoom']);
export const GameMap = z.object({
  id: Id, name: text, kind: MapKind.optional(), location: Id, tileset: Id.optional(),
  /** the map a hero arrives in when their location changes to `location` (exactly one per mapped location) */
  entry: z.boolean().default(false),
  /** location services deliberately left to the menu for now (e.g. a temple that is decoration so far) */
  menuOnly: z.array(z.string()).default([]),
  /** reached only by a dedicated entry (a development or art-test start), not by walking from the town: validated from its own spawn */
  standalone: z.boolean().optional(),
  rows: z.array(z.string()).optional(), marks: z.record(Ch, MapMark).optional(),
  /** build this map from a template: facilities fill the template's slots, `exitTo` is where its exit door leads */
  template: Id.optional(),
  params: z.object({
    facilities: z.array(z.object({ facility: Id, label: text.optional() }).strict()).default([]),
    exitTo: z.object({ map: Id, door: Id }).strict().optional(),
  }).strict().optional(),
}).strict();
export const MapTemplate = z.object({
  id: Id, name: text, kind: MapKind, tileset: Id, rows: z.array(z.string()).min(1), marks: z.record(Ch, MapMark),
  /** letters of the facility marks in slot order (marks with facility "slot:N"), and the letter of the exit door */
  slots: z.object({ facilities: z.array(Ch).default([]), exit: Ch.optional() }).strict(),
}).strict();
/** A place's functions: which existing engine actions it narrows the action menu to. It never decides what is allowed. */
export const Facility = z.object({
  id: Id, name: text,
  /** action ids; a trailing * matches a prefix */
  actions: z.array(z.string()).default([]), categories: z.array(z.string()).default([]),
  /** offered here only to somebody of age (S18): nobody under sixteen sees them, not even as refused */
  grownActions: z.array(z.string()).default([]),
  /** what the object says when there is nothing to do at it (a notice board a child can only read) */
  plain: text.optional(),
  /** gold a room costs where this facility offers sleep (0 or absent: free); a free alternative is always offered beside a paid room */
  fee: z.number().min(0).optional(),
}).strict();
/** Where a named NPC is, by hour of day. Pure data: the position is derived from the clock, never saved. */
export const Presence = z.object({
  id: Id, // the NPC's id
  routine: z.array(z.object({
    /** [from, to) in hours; from > to wraps past midnight */
    hours: z.tuple([z.number().min(0).max(24), z.number().min(0).max(24)]), map: Id, anchor: Id,
  }).strict()).default([]),
  /** flavour lines (presentation only); picked by hash of (npc, day) */
  barks: z.array(text).default([]),
}).strict();

// ---------------------------------------------------------------- command combat (S19)
export const STATUSES = ['burning', 'bleeding', 'poisoned', 'chilled', 'soaked', 'blinded', 'weakened', 'exposed', 'bound', 'silenced', 'braced', 'warded', 'quickened'] as const;
const Status = z.enum(STATUSES);
/** What an ability does beyond its damage. `chance` defaults to certain. */
const Fx = z.discriminatedUnion('t', [
  z.object({ t: z.literal('status'), id: Status, turns: z.number().int().min(1).max(3), on: z.enum(['target', 'self']).default('target'), chance: z.number().min(0).max(1).default(1) }).strict(),
  z.object({ t: z.literal('heal'), factor: z.number() }).strict(),
  z.object({ t: z.literal('shield'), factor: z.number() }).strict(),
  z.object({ t: z.literal('restore'), pool: z.enum(['mana', 'vigor']), amount: z.number().int() }).strict(),
  z.object({ t: z.literal('counter'), reduce: z.number().min(0).max(1), factor: z.number() }).strict(),
  z.object({ t: z.literal('drain'), factor: z.number().min(0).max(1) }).strict(),
  z.object({ t: z.literal('bonus'), status: Status, mult: z.number(), consume: z.boolean().default(false) }).strict(),
  z.object({ t: z.literal('field'), id: z.enum(['lit', 'rain']), turns: z.number().int().min(1).max(4) }).strict(),
  z.object({ t: z.literal('cleanse') }).strict(),
  z.object({ t: z.literal('reveal') }).strict(),
  z.object({ t: z.literal('flee'), bonus: z.number() }).strict(),
]);
export const Ability = z.object({
  id: Id, name: text, desc: text,
  discipline: z.enum(['general', 'martial', 'magic', 'beast', 'enemy', 'item']),
  school: z.string().optional(), element: z.string().optional(),
  delivery: z.enum(['contact', 'projectile', 'area', 'self']),
  scaling: z.enum(['physical', 'magical', 'none']),
  power: z.number().min(0), accuracy: z.number().int().min(10).max(100).default(95), priority: z.number().int().min(-3).max(3).default(0),
  cost: z.object({ mana: z.number().int().optional(), vigor: z.number().int().optional(), health: z.number().int().optional() }).strict().default({}),
  /** full protection: blocks eligible attacks on success, priority +5, shares the guard streak */
  protect: z.boolean().default(false), unblockable: z.boolean().default(false), glance: z.boolean().default(false),
  /** goes straight through defence */
  pierce: z.boolean().default(false),
  poise: z.number().int().min(0).max(5).default(1),
  /** a round of preparation before it lands; broken poise always stops it, 'contact' also any blow that lands */
  charge: z.object({ interrupt: z.enum(['poise', 'contact']), cue: text }).strict().optional(),
  effects: z.array(Fx).default([]),
  /** who may prepare it: the least rank in any one of these tracks (absent: anyone) */
  requires: z.object({ martial: z.number().int().optional(), school: z.string().optional(), rank: z.number().int().optional(), tamer: z.number().int().optional(), style: z.string().optional() }).strict().optional(),
  /** the beast ability this gives a body to */
  beast: z.string().optional(),
  /** what it is good for outside a fight */
  world: z.string().optional(), tags: z.array(z.string()).default([]),
}).strict();
export const EnemyScript = z.object({
  id: Id, name: text, desc: text, enemy: Id,
  temperament: z.enum(['aggressive', 'careful', 'cunning', 'wild', 'disciplined']),
  moves: z.array(z.object({ move: Id, weight: z.number().positive() }).strict()).min(1),
  immune: z.array(z.string()).default([]), absorb: z.array(z.string()).default([]),
  /** how much longer it stands in a command fight than its shared numbers say (bosses) */
  endurance: z.number().min(1).max(3).default(1),
  phases: z.array(z.object({ below: z.number().min(0).max(1), say: text, moves: z.array(z.object({ move: Id, weight: z.number().positive() }).strict()).min(1) }).strict()).optional(),
}).strict();
export const Passive = z.object({
  id: Id, name: text, desc: text, slot: z.enum(['learned', 'advanced']),
  requires: z.object({ martial: z.number().int().optional(), school: z.number().int().optional(), tamer: z.number().int().optional() }).strict(),
  effect: z.enum(['steady_guard', 'deep_breath', 'keen_eye', 'thick_skin', 'quick_feet', 'still_mind', 'pack_bond', 'second_wind']),
}).strict();

// ---------------------------------------------------------------- registry of content types
export const SCHEMAS = {
  class: Class, race: Race, background: Background, family: FamilyStatus, gift: Gift, flaw: Flaw, powerSystem: PowerSystem,
  school: School, spell: Spell, martialStyle: MartialStyle, technique: Technique,
  recipe: Recipe, potion: Potion, ingredient: Ingredient,
  material: Material, weaponAbility: WeaponAbility, weapon: Weapon, armor: Armor, item: Item, artifact: Artifact, itemSet: ItemSet,
  beast: Beast, egg: Egg, guild: Guild, contract: Contract, academy: Academy,
  enemy: Enemy, lootTable: LootTable, dungeon: Dungeon, dungeonRoom: DungeonRoom, arenaFighter: ArenaFighter, arenaEvent: ArenaEvent,
  event: Event, eventChain: EventChain, feat: Feat, title: Title, nobleRank: NobleRank, meter: Meter, faction: Faction,
  deity: Deity, decree: Decree, npc: NPC, location: Location, region: Region, injury: Injury,
  winPath: WinPath, metaUnlock: MetaUnlock, achievement: Achievement, discoveryChain: DiscoveryChain,
  merchant: Merchant, businessType: BusinessType, innateTrait: InnateTrait, path: Path, advancedClass: AdvancedClass,
  historicalFigure: HistoricalFigure, ancientSystem: AncientSystem, folktale: Folktale, ancientCombination: AncientCombination,
  tileset: Tileset, map: GameMap, mapTemplate: MapTemplate, facility: Facility, presence: Presence, campus: Campus, aftermath: Aftermath, opportunity: Opportunity,
  ability: Ability, enemyScript: EnemyScript, passive: Passive,
} as const;
export type ContentType = keyof typeof SCHEMAS;
export type ContentOf<T extends ContentType> = z.infer<(typeof SCHEMAS)[T]>;
/** Input type (defaults optional) — what content authors write. */
export type ContentInput<T extends ContentType> = z.input<(typeof SCHEMAS)[T]>;

export type ClassDef = ContentOf<'class'>; export type RaceDef = ContentOf<'race'>; export type BackgroundDef = ContentOf<'background'>;
export type PowerSystemDef = ContentOf<'powerSystem'>; export type SchoolDef = ContentOf<'school'>; export type SpellDef = ContentOf<'spell'>;
export type MeterDef = ContentOf<'meter'>; export type LocationDef = ContentOf<'location'>; export type RegionDef = ContentOf<'region'>;
export type NpcDef = ContentOf<'npc'>; export type CampusDef = ContentOf<'campus'>; export type AftermathDef = ContentOf<'aftermath'>; export type OpportunityDef = ContentOf<'opportunity'>; export type FeatDef = ContentOf<'feat'>;
export type MetaUnlockDef = ContentOf<'metaUnlock'>; export type ItemDef = ContentOf<'item'>; export type InjuryDef = ContentOf<'injury'>;
export type ChainDef = ContentOf<'eventChain'>; export type WinPathDef = ContentOf<'winPath'>;
export type TilesetDef = ContentOf<'tileset'>; export type MapDef = ContentOf<'map'>; export type MapTemplateDef = ContentOf<'mapTemplate'>;
export type FacilityDef = ContentOf<'facility'>; export type PresenceDef = ContentOf<'presence'>; export type MapMarkDef = z.infer<typeof MapMark>;

/** Helper for content files: `export default content('school', [ ... ])` — typed input, validated at load. */
export function content<T extends ContentType>(type: T, items: ContentInput<T>[]): { type: T; items: ContentInput<T>[] } {
  return { type, items };
}
