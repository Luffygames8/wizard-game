/** Run saves: 3 slots + autosave, versioned, exportable as a text code. Meta lives elsewhere (meta.ts). */
import { newCharacter, levelFromRanks } from './character';
import type { RunState } from './state';
import { all, find } from './db';
import { WEAPON_GRADES } from '../data/schemas';
import { durableStorage, type DurableStorage } from './storage';

export interface Storage { get(k: string): string | null; set(k: string, v: string): void; remove(k: string): void; keys(): string[] }

export function memoryStorage(init: Record<string, string> = {}): Storage {
  const m = new Map(Object.entries(init));
  return { get: k => m.get(k) ?? null, set: (k, v) => void m.set(k, v), remove: k => void m.delete(k), keys: () => [...m.keys()] };
}
/** The game's storage: see storage.ts for what happens when the browser cannot save. */
export function browserStorage(): DurableStorage { return durableStorage(() => globalThis.localStorage); }

export const SAVE_VERSION = 13;
export const SLOTS = ['auto', '1', '2', '3'] as const;
export type Slot = (typeof SLOTS)[number];
const key = (slot: Slot) => `arcane-life:run:v2:${slot}`;
/** The storage key of a slot (the interface reads raw slot text for export). */
export const slotKey = key;

export interface SaveFile { format: 'arcane-life'; version: number; savedAt: number; summary: SaveSummary; run: RunState }
export interface SaveSummary { name: string; class: string; race: string; turn: number; ageYears: number; status: RunState['status'] }

/** Migrations from older save versions, keyed by the version they upgrade FROM. */
const MIGRATIONS: Record<number, (f: any) => any> = {
  /**
   * v2 -> v3 (roadmap Phase 1): minute-precision calendar, stored game mode, story-pace doom clock.
   * v2 runs were already under way with the doom clock running, so their Calamity counts as started.
   */
  2: (f: any) => {
    const r = f.run;
    r.version = 3;
    r.clock.minute ??= 0;
    r.gameMode ??= r.sys?.dungeons?.delve ? 'dungeon' : 'world';
    r.calamity = { ...r.calamity, started: r.calamity?.started ?? !!r.calamity?.id, triggerAge: r.calamity?.triggerAge ?? Math.floor((r.hero?.ageSeasons ?? 64) / 4), pace: r.calamity?.pace ?? 0 };
    return { ...f, version: 3, run: r };
  },
  /**
   * v3 -> v4 (roadmap §5.5): character model (level, talent, affinities, traits, achievements, education) and the
   * rename of the purchasable "talent" perks to Gifts. Adults from older saves get a level derived from their ranks.
   */
  3: (f: any) => {
    const r = f.run;
    r.version = 4;
    if (r.hero.talent !== undefined && r.hero.gift === undefined) r.hero.gift = r.hero.talent;
    delete r.hero.talent;
    if (!r.hero.char) {
      r.hero.char = newCharacter();
      r.hero.char.level = levelFromRanks(r);
    }
    return { ...f, version: 4, run: r };
  },
  /**
   * v4 -> v5 (roadmap Phase 5): guilds may have any number of ranks; the Adventurers' Guild's six badges
   * (Copper..Platinum, Guildmaster) map onto its seven ranks F..S. A Guildmaster keeps the leadership at S.
   */
  4: (f: any) => {
    const r = f.run;
    r.version = 5;
    const ranks = r.meters?.guild_rank;
    if (ranks && typeof ranks === 'object' && ranks.adventurers_guild) ranks.adventurers_guild = ADVENTURER_BADGE_TO_RANK[ranks.adventurers_guild] ?? ranks.adventurers_guild;
    return { ...f, version: 5, run: r };
  },
  /**
   * v5 -> v6 (roadmap Phase 6): no beast needs food. Hunger and the hand-feeding turn are dropped. Bond levels and
   * bond points are kept; beasts already past bond 2 are credited with the shared experiences that level needs now
   * (at most 3 of each kind per step), so no companion is set back. Personality and affinities are rolled on first use.
   */
  5: (f: any) => {
    const r = f.run;
    r.version = 6;
    const b = r.sys?.beasts;
    if (b) {
      delete b.fedTurn;
      for (const inst of [...(b.party ?? []), ...(b.waiting ?? [])]) {
        delete inst.hunger;
        const n = 3 * Math.max(0, (inst.bond ?? 1) - 2);
        inst.exp ??= { combat: n, habitat: n, element: n, trust: n, ritual: n, travel: n };
      }
    }
    return { ...f, version: 6, run: r };
  },
  /**
   * v6 -> v7 (roadmap Phase 7): fine and masterwork smithing patterns now need a learned blueprint. A smith is
   * credited with every pattern their rank already let them forge, and with the pattern of every piece they own,
   * so no one loses what they could make. New equipment slots start empty; items keep their identity.
   */
  6: (f: any) => {
    const r = f.run;
    r.version = 7;
    const sm = r.sys?.smithing;
    if (sm) {
      const rank = r.sys?.progress?.smithing?.rank ?? 0;
      const known = new Set<string>(sm.blueprints ?? []);
      for (const t of [...all('weapon'), ...all('armor')]) {
        const g = WEAPON_GRADES.indexOf(t.grade);
        if (g >= 1 && g <= 2 && g + 1 <= rank) known.add(t.id);
      }
      for (const g of sm.gear ?? []) known.add(g.tpl);
      sm.blueprints = [...known];
    }
    return { ...f, version: 7, run: r };
  },
  /**
   * v7 -> v8 (roadmap Phase 8): an active delve resumes in dungeon mode, with its loot keyed per room from here on;
   * the lore state starts empty and counts only explorations made after the upgrade.
   */
  7: (f: any) => {
    const r = f.run;
    r.version = 8;
    const d = r.sys?.dungeons?.delve;
    if (d) { d.lootN ??= {}; r.gameMode = 'dungeon'; }
    r.sys ??= {}; r.sys.lore ??= { heard: [], step: {}, done: [], tries: {}, knowledge: [], combos: [], hiddenFound: [], explores: r.stats?.explores ?? 0 };
    return { ...f, version: 8, run: r };
  },
  /** v8 -> v9 (roadmap Phase 9): the old apothecary and the founded institution become businesses. */
  8: (f: any) => {
    const r = f.run;
    r.version = 9;
    r.sys ??= {};
    const b = r.sys.business ??= { list: [], npc: [], next: 1 };
    const add = (type: string, location: string, name: string, founded: number) => {
      if (b.list.some((x: any) => x.type === type)) return;
      b.list.push({ id: `b${b.next++}`, type, name, location, founded, quality: 45, reputation: 25, staff: [], upgrades: [], price: 'normal', managed: r.clock.turn, unpaid: 0 });
    };
    const ap = r.sys.alchemy?.apothecary;
    if (ap) add('apothecary', ap.location, `${ap.location} Apothecary`, ap.openedTurn ?? r.clock.turn);
    const inst = r.sys.social?.institution;
    if (inst) add('private_academy', inst.location, inst.name, inst.founded ?? r.clock.turn);
    return { ...f, version: 9, run: r };
  },
  /** v9 -> v10 (roadmap Phase 10): traits carry what they are believed to be (divine, profane or neither). */
  9: (f: any) => {
    const r = f.run;
    r.version = 10;
    for (const tr of r.hero?.char?.traits ?? []) {
      const d = find('innateTrait', tr.id);
      tr.believed ??= d?.apparent ?? d?.truth ?? 'none';
      if (d) tr.tier = d.tier;
    }
    return { ...f, version: 10, run: r };
  },
  // Phase 11: wins are secured rather than ending the life; existing saves carry no open victory
  10: (f: any) => ({ ...f, version: 11, run: { ...f.run, version: 11 } }),
  /**
   * v11 -> v12 (removal pass): the Calamity doom clock, story pace and the stagnation resource are gone. The four counter chains
   * are now independent legendary storylines, so chains, steps, flags and feats are left exactly as they are: an unfinished chain
   * carries on, and a finished one earns its legendary feat on the next check. Nothing the player earned is removed.
   */
  11: (f: any) => {
    const r = f.run;
    r.version = 12;
    delete r.calamity;
    if (r.res) delete r.res.stagnation;
    if (r.stats) delete r.stats._lastVariety;
    r.flags ??= {};
    for (const k of ['doom_max', 'calamity_foreshadowed', 'calamity_trigger_age']) delete r.flags[k];
    // a threat already ended (the old flag, or any finished legend chain) counts as a completed legend
    const done = Object.entries(r.chains ?? {}).some(([id, st]) => LEGEND_CHAINS.includes(id) && st === 'done');
    if (r.flags.calamity_averted || done) r.flags.legend_completed = true;
    // each finished legend is this life's own deed (its feat triggers on this flag, so a successor does not earn it again)
    for (const [id, st] of Object.entries(r.chains ?? {})) if (LEGEND_CHAINS.includes(id) && st === 'done') r.flags[`legend_done:${id}`] = true;
    // nemesis pacts with the Calamity: there is no doom to feed any more
    for (const rel of Object.values(r.relations ?? {}) as { tags?: string[] }[]) if (rel.tags) rel.tags = rel.tags.filter(t => t !== 'calamity_pact');
    if (r.sys?.social) delete r.sys.social.pactDoom;
    return { ...f, version: 12, run: r };
  },
  /**
   * v12 -> v13 (education): academies have divisions and a graduation is a qualification. An existing enrolment is in the academy division and every graduation becomes a
   * qualification with the rank recorded at the time. Purely added: nothing is removed or reworded, so `downgradeV13` restores a v12 run exactly.
   */
  12: (f: any) => {
    const r = f.run;
    r.version = 13;
    const I = r.sys?.institutions;
    if (I?.academy) I.academy.division ??= 'academy';
    if (I?.graduated?.length) {
      const education = (r.hero?.char?.education ?? []) as { kind: string; place: string; toTurn?: number; result?: string }[];
      I.qualifications ??= (I.graduated as string[]).map(academy => {
        const e = education.find(x => x.kind === 'academy' && x.place === academy && x.result);
        const only = I.graduated.length === 1 && typeof r.flags?.graduation_rank === 'string' ? r.flags.graduation_rank : 'pass';
        const rank = e?.result === 'graduated with honours' ? 'honours' : e?.result === 'graduated with merit' ? 'merit' : e?.result === 'graduated' ? 'pass' : only;
        return { academy, division: 'academy', rank, ...(e?.toTurn !== undefined ? { turn: e.toTurn } : {}) };
      });
    }
    return { ...f, version: 13, run: r };
  },
};
/** Takes a v13 run back to v12 (the reverse of the education migration): see scripts/downgrade-v13.ts. */
export function downgradeV13(file: any): any {
  if (file?.version !== 13) throw new Error('Only a version 13 save can be taken back to 12.');
  const f = JSON.parse(JSON.stringify(file));
  f.version = 12; f.run.version = 12;
  const I = f.run.sys?.institutions;
  if (I) { delete I.qualifications; if (I.academy) delete I.academy.division; }
  return f;
}
/** The four legendary counter-chains (formerly the Calamity counter chains). Their ids never change: saves refer to them. */
export const LEGEND_CHAINS = ['chain_lich', 'chain_void', 'chain_dragon', 'chain_plague'];
/** Old badge (1 Copper .. 6 Guildmaster) -> new rank (1 F .. 7 S). */
export const ADVENTURER_BADGE_TO_RANK = [0, 1, 2, 3, 5, 6, 7];

export function summarize(s: RunState): SaveSummary {
  return { name: s.hero.name, class: s.hero.class, race: s.hero.race, turn: s.clock.turn, ageYears: Math.floor(s.hero.ageSeasons / 4), status: s.status };
}
export function serialize(s: RunState, now = Date.now()): string {
  const f: SaveFile = { format: 'arcane-life', version: SAVE_VERSION, savedAt: now, summary: summarize(s), run: s };
  return JSON.stringify(f);
}
/**
 * A scene open in a save that this build does not have (a rolled-back or removed event) could never be answered: drop it rather than leave the run stuck.
 * Nothing is applied or re-drawn. Skipped while no event content is loaded at all, so an unbooted caller cannot mistake every scene for a missing one.
 */
function dropUnknownPending(r: RunState) {
  if (r.pending && all('event').length && !find('event', r.pending.id)) r.pending = undefined;
}
export function deserialize(text: string): RunState {
  let f = JSON.parse(text);
  if (!f || f.format !== 'arcane-life') {
    if (f && f.version === undefined && f.hero) throw new Error('This is a version 1 (classic) save. Load it from the Classic mode.');
    throw new Error('Not an Arcane Life save.');
  }
  while (f.version < SAVE_VERSION) {
    const m = MIGRATIONS[f.version];
    if (!m) throw new Error(`Cannot upgrade save from version ${f.version}.`);
    f = m(f);
  }
  if (f.version > SAVE_VERSION) throw new Error('This save comes from a newer version of the game.');
  const r = f.run as RunState;
  if (!r || r.version !== SAVE_VERSION || !r.hero || !r.clock) throw new Error('Save is damaged.');
  dropUnknownPending(r);
  return r;
}
export function saveRun(store: Storage, slot: Slot, s: RunState) { store.set(key(slot), serialize(s)); }
export function loadRun(store: Storage, slot: Slot): RunState | null { const t = store.get(key(slot)); return t ? deserialize(t) : null; }
export function deleteRun(store: Storage, slot: Slot) { store.remove(key(slot)); }
export function listSlots(store: Storage): { slot: Slot; summary?: SaveSummary; savedAt?: number; error?: string }[] {
  return SLOTS.map(slot => {
    const t = store.get(key(slot));
    if (!t) return { slot };
    try { const f = JSON.parse(t) as SaveFile; return { slot, summary: f.summary, savedAt: f.savedAt }; } catch { return { slot, error: 'damaged' }; }
  });
}
/** Portable text code (base64 of UTF-8 JSON). */
export function exportCode(s: RunState): string {
  const bytes = new TextEncoder().encode(serialize(s));
  let bin = ''; bytes.forEach(b => (bin += String.fromCharCode(b)));
  return btoa(bin);
}
export function importCode(code: string): RunState {
  const trimmed = code.trim();
  if (trimmed.startsWith('{')) return deserialize(trimmed);
  const bin = atob(trimmed.replace(/\s+/g, ''));
  const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
  return deserialize(new TextDecoder().decode(bytes));
}
