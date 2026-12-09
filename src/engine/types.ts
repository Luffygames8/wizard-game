// ---------- Shared data + state types ----------
export type StatId = 'might' | 'agility' | 'intellect' | 'willpower' | 'charisma' | 'luck';
export const STATS: StatId[] = ['might', 'agility', 'intellect', 'willpower', 'charisma', 'luck'];
export type Realm = 'surface' | 'underworld';
export type Econ = 'poor' | 'middle' | 'rich';
export type Phase = 'childhood' | 'academy' | 'adventure' | 'ended';
export type GameMode = 'childhood' | 'academy' | 'world' | 'dungeon' | 'event' | 'ended';

export interface AffinityDef {
  id: string; name: string; archetype: string; color: string; color2: string; desc: string; adjacent: string[];
  spells: SpellDef[];
}
export interface SpellDef {
  name: string; minLevel: number; mana: number; power: number;
  kind: 'damage' | 'heal' | 'shield' | 'drain' | 'stun' | 'dot';
}

export interface Lineage {
  id: string; name: string; desc: string; stats: Partial<Record<StatId, number>>;
  affinity: Record<string, number>; traits: string[]; color: string; color2?: string;
}
export interface RaceDef {
  id: string; name: string; desc: string; lifespan: number; stats: Partial<Record<StatId, number>>;
  affinity: Record<string, number>; // + = head start and faster learning, - = penalty
  traits: string[]; realm: Realm | 'any'; lineages?: Lineage[]; lineageLabel?: string;
  skin: string[]; hair: string[]; eyes: string[];
}

export interface Cond {
  minAge?: number; maxAge?: number; race?: string[]; notRace?: string[]; background?: string[]; econ?: Econ[];
  realm?: Realm; location?: string[]; locationKind?: ('city' | 'wild')[]; flag?: string; notFlag?: string;
  minMorality?: number; maxMorality?: number; minGold?: number; minPrestige?: number; minTalent?: number;
  affinity?: { id: string; min: number }; anyAffinity?: number; minTier?: number; maxTier?: number; hasEgg?: boolean;
  minLevel?: number;
}

export interface Effect {
  stats?: Partial<Record<StatId, number>>;
  aff?: Record<string, number>;      // practice points ("*" = strongest affinity, "?" = random affinity)
  gold?: number; goldPct?: number; morality?: number; prestige?: number; infamy?: number; xp?: number;
  hp?: number; mana?: number; days?: number;
  item?: string | string[]; loot?: string; // loot table id
  egg?: string | true; artifact?: string | true;
  flag?: string; unflag?: string;
  rel?: number;                       // relationship change with the event's NPC
  npcRel?: { npc: string; delta: number };
  fight?: string;                     // enemy id or "*" for location enemy
  title?: string; travel?: string; msg?: string;
  public?: boolean;                   // public deeds scale morality impact and prestige
}
export interface Choice {
  text: string; requires?: Cond; hint?: string;
  effects?: Effect;
  check?: { stat?: StatId; aff?: string; dc: number; success: Effect; fail: Effect; successText?: string; failText?: string };
  result?: string;
}
export interface GameEvent {
  id: string; phase: 'childhood' | 'academy' | 'adventure'; title: string; text: string;
  cond?: Cond; weight?: number; choices: Choice[]; once?: boolean; npcRole?: string; tag?: 'city' | 'wild' | 'road' | 'any';
}

export interface BackgroundDef {
  id: string; name: string; econ: Econ; realm: Realm | 'any'; desc: string;
  stats: Partial<Record<StatId, number>>; affinity: Record<string, number>; gold: number;
  morality: number; prestige: number; traits: string[]; items?: string[]; regions?: string[];
}
export interface TalentDef { id: string; name: string; tier: number; slots: number; weight: number; learn: number; color: string; desc: string }

export interface LocationDef {
  id: string; name: string; realm: Realm; kind: 'city' | 'wild'; tier: number; desc: string;
  culture: string; // dominant race
  connections: Record<string, number>; // id -> travel days
  danger: number; enemies: string[]; produces: string[]; demands: string[];
  attitudes: Partial<Record<string, number>>; // race -> -3..3
  affinityBonus?: Record<string, number>;
  scene: SceneDef; jobs?: string[]; court?: boolean; gate?: boolean; birthplace?: boolean;
  landPrice: number; minLevel?: number;
}
export interface SceneDef {
  sky: [string, string]; ground: string; ground2: string; accent: string;
  layers: ('mountains' | 'hills' | 'forest' | 'castle' | 'sea' | 'town' | 'peaks' | 'ruins' | 'cave' | 'necropolis' | 'gothic' | 'tents' | 'forge' | 'treecity' | 'river' | 'lava' | 'snow' | 'mushrooms')[];
  celestial: 'sun' | 'moon' | 'bloodmoon' | 'none' | 'aurora';
  stars?: boolean; fog?: string;
}

export type ItemKind = 'consumable' | 'staff' | 'robe' | 'hat' | 'trinket' | 'good' | 'egg' | 'artifact' | 'tool';
export interface ItemDef {
  id: string; name: string; kind: ItemKind; value: number; desc: string; icon: string; color?: string;
  stats?: Partial<Record<StatId, number>>; aff?: Record<string, number>; // equipment/artifact bonuses (aff = bonus % to spell power)
  heal?: number; restore?: number; rarity?: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
  realm?: Realm; capacity?: number;
  availability?: 'ubiquitous' | 'common' | 'uncommon' | 'rare' | 'elite' | 'legendary' | 'unique';
  slot?: 'weapon' | 'wand' | 'staff' | 'tome' | 'armor' | 'robe' | 'hat' | 'trinket';
  setId?: string;
  uniqueScope?: 'life' | 'world';
}
export interface LootTable { id: string; entries: { item?: string; egg?: string | true; artifact?: true; gold?: [number, number]; w: number }[] }

export interface EnemyDef {
  id: string; name: string; hp: number; atk: number; def: number; level: number; weak: string[]; resist: string[];
  shape: 'beast' | 'humanoid' | 'slime' | 'undead' | 'dragon' | 'spirit' | 'golem' | 'bird' | 'insect';
  color: string; color2: string; loot: string; gold: [number, number]; xp: number; affinity?: string; evil?: boolean;
  desc: string;
}

export interface CreatureDef {
  id: string; name: string; affinity: string; body: 'dragon' | 'bird' | 'feline' | 'serpent' | 'wyrm' | 'beast';
  color: string; color2: string; eggColor: string; eggSpots: string; hatchDays: number; growDays: [number, number];
  stages: [string, string, string]; power: number; desc: string; rarity: number; realm?: Realm;
  bondCondition?: 'combat' | 'exploration' | 'study' | 'social' | 'rest';
}

export interface ArtifactDef {
  id: string; name: string; desc: string; lore: string; color: string; shape: 'orb' | 'crown' | 'blade' | 'tome' | 'amulet' | 'chalice' | 'mask' | 'ring';
  stats?: Partial<Record<StatId, number>>; aff?: Record<string, number>; special?: string; realm?: Realm;
}

export interface BusinessDef {
  id: string; name: string; desc: string; cost: number; license: number; prestigeReq: number; income: number;
  prestigePerWeek: number; minTier: number; maxTier?: number; requiresKind?: 'city' | 'wild'; illegal?: boolean;
  morality?: number; needsAffinity?: number; icon: string; produces?: string; housing?: boolean; maxLevel: number;
  locations?: string[];
}

export interface ClassDef {
  id: string; name: string; desc: string; aff?: Record<string, number>; stats?: Partial<Record<StatId, number>>;
  anyMain?: number; // practice points into a chosen main affinity
  prestige?: number; gold?: number; academies?: string[]; minTerm?: number;
}
export interface AcademyDef {
  id: string; name: string; location: string; realm: Realm; tuition: number; prestige: number; desc: string;
  minTalent?: number; scholarshipTalent?: number; econ?: Econ[]; classes: string[]; races?: string[];
}
export interface NpcDef {
  id: string; name: string; race: string; location: string; role: string; desc: string; likes: string[];
  morality: number; trainer?: string; seed?: number;
}
export interface TitleDef {
  id: string; name: string; rank: number; realm: Realm; prestige: number; gold: number; minMorality?: number;
  maxMorality?: number; needsProperty?: number; desc: string; requiresTitle?: string; court: string;
}

// ---------- Runtime state ----------
export interface AffinityState { lvl: number; main: boolean }
export interface DisciplineState {
  rank: number;
  xp: number;
  accomplishments: number;
  mentor?: string;
}
export interface Stack { id: string; qty: number }
export interface ItemInstance {
  instanceId: string;
  itemId: string;
  qty: number;
  provenance?: string;
  uniqueScope?: 'life' | 'world';
  acquiredAt: number;
}
export interface CalendarState {
  minuteOfDay: number;
  dayOfYear: number;
  year: number;
  plannedBlock?: 'morning' | 'afternoon' | 'evening' | 'night';
}
export interface CalamityState {
  started: boolean;
  progress: number;
  triggeredAge?: number;
  triggerAge: number;
  paceMultiplier: number;
}
export interface Player {
  name: string; race: string; lineage?: string; background: string; birthplace: string; talent: string;
  stats: Record<StatId, number>; statPoints: number; hp: number; mana: number; level: number; xp: number;
  gold: number; morality: number; prestige: number; infamy: number; bounty: number;
  affinities: Record<string, AffinityState>; inventory: Stack[];
  itemInstances: ItemInstance[];
  ageStage: 'birth' | 'childhood' | 'academy' | 'adult';
  traits: string[];
  gifts: string[];
  achievements: string[];
  disciplines: Record<string, DisciplineState>;
  equipment: {
    staff?: string; wand?: string; weapon?: string; tome?: string;
    robe?: string; armor?: string; hat?: string; trinket?: string;
  };
  artifacts: string[]; titles: string[]; looks: { skin: number; hair: number; hairStyle: number; eyes: number };
}
export interface NpcState {
  id: string; name: string; race: string; location: string; role: string; rel: number; met: boolean;
  dynamic?: 'mentor' | 'rival' | 'ally' | 'apprentice' | 'nemesis' | 'classmate' | 'graduate' | 'patron';
  affinity?: string; skill?: number; seed: number; generated?: boolean; morality: number; likes: string[];
  lastTalk?: number;
  age?: number;
  career?: string;
  alive?: boolean;
}
export interface Property {
  id: string; location: string; kind: 'land' | 'business'; business?: string; level: number; name: string;
  earned: number;
}
export interface EggState { id: string; creature: string; progress: number }
export interface CreatureState {
  id: string;
  creature: string;
  name: string;
  stage: 0 | 1 | 2;
  growth: number;
  bond: number;
  affinity?: string;
  personality?: 'bold' | 'cautious' | 'playful' | 'loyal';
  variant?: 'common' | 'rare';
}
export interface Contract { id: string; title: string; enemy: string; pay: number; days: number; desc: string; morality: number; evil?: boolean }
export interface GuildState {
  rank: number;
  reputation: number;
  contracts: number;
  nonCombatContributions: number;
  rivalIds: string[];
  partyIds: string[];
  specialAssignments: string[];
}
export interface CombatState {
  enemy: string; name: string; ehp: number; emax: number; eatk: number; edef: number; log: string[]; shield: number; stunned: number;
  dot: number; dotTurns: number; usedUndying?: boolean;
  context: 'encounter' | 'contract' | 'event' | 'duel'; pay?: number; turn: number; fx?: { aff: string; key: number; target: 'enemy' | 'self' };
  over?: 'win' | 'lose' | 'fled'; rewards?: string[]; morality?: number; onWin?: string; npc?: string;
}
export interface DungeonState {
  id: string;
  name: string;
  category: 'ruin' | 'cavern' | 'vault' | 'crypt';
  depth: number;
  floors: number;
  clearedFloors: number;
  resetModel: 'never' | 'story' | 'daily';
  repeatModifier: number;
  lootSeed: number;
  discovered: boolean;
}
export interface LogEntry { day: number; text: string; tone?: 'good' | 'bad' | 'info' | 'gold' }
export interface PendingEvent { id: string; npc?: string; result?: string; resultTone?: 'good' | 'bad' | 'info' }
export interface InnateTraitState {
  id: string;
  tier: 'basic' | 'advanced' | 'rare' | 'divine' | 'profane';
  classified: boolean;
  awakening: number;
}
export interface Recipe {
  id: string;
  name: string;
  result: string;
  ingredients: Record<string, number>;
  disciplineRank: number;
  goldCost: number;
}
export interface VictoryState {
  secured: boolean;
  continuing: boolean;
  legacyAwarded: boolean;
  successorId?: string;
  institutionalContinuity: string[];
}
export interface ChronicleEntry {
  id: string;
  title: string;
  text: string;
  lifeSeed: number;
  age: number;
  day: number;
}

export interface GameState {
  version: 3; seed: number; rng: number; phase: Phase; mode: GameMode;
  ageDays: number; day: number; calendar: CalendarState; calamity: CalamityState;
  player: Player; location: string; log: LogEntry[]; flags: Record<string, number | boolean>;
  pending?: PendingEvent; childhoodYear: number; childStep: 'event' | 'focus';
  academy?: {
    id: string;
    term: number;
    step: 'choose' | 'affinity' | 'classes' | 'event' | 'free' | 'graduate';
    grades: number[];
    classmates: string[];
    graduatedRank?: string;
    year: number;
    breaks: number;
    status: 'enrolled' | 'on_break' | 'withdrawn' | 'dismissed';
    facultyQuality: number;
    departments: string[];
  };
  npcs: Record<string, NpcState>; market: Record<string, Record<string, number>>;
  properties: Property[]; licenses: string[]; eggs: EggState[]; creatures: CreatureState[]; activeCreature?: string;
  apprentices: string[]; combat?: CombatState; contracts?: { loc: string; day: number; list: Contract[] };
  stats: { kills: number; earned: number; explored: number; deeds: number; crimes: number; weeks: number };
  ending?: { title: string; text: string; score: number };
  nextId: number;
  guild: GuildState;
  factions: Record<string, { reputation: number; rank: number }>;
  knownRecipes: string[];
  journalEntries: string[];
  dungeon?: DungeonState;
  discoveries: string[];
  folktales: string[];
  monsterEcology: Record<string, number>;
  innateTraits: InnateTraitState[];
  awakenedPaths: string[];
  hybridClasses: string[];
  victory: VictoryState;
  meta: {
    achievements: string[];
    hiddenAchievements: string[];
    discoveries: string[];
    chronicle: ChronicleEntry[];
    legacy: number;
  };
}
