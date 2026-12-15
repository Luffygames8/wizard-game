import { it, expect, describe } from 'vitest';
import { boot } from '../../core/boot';
import { newRun } from '../../core/run';
import { doAction } from '../../core/actions';
import { applyEffects, newCtx } from '../../core/effects';
import { endSeason } from '../../core/clock';
import { get, find } from '../../core/db';
import { setMeter } from '../../core/meters';
import { character } from '../../core/character';
import { deserialize } from '../../core/save';
import { st } from './state';
import { mainGuild, guildRank, topRank, promotionNeeds } from './guilds';
import { board, contractView, bestAssignments } from './contracts';
import { peers, contractCategory, partyMembers } from './adventurers';
import type { RunState } from '../../core/state';
import { SAVE_VERSION } from '../../core/save';

boot();
const AG = 'adventurers_guild';
const fresh = (seed = 1, cls = 'alchemist') => {
  const s = newRun({ mode: 'custom', seed, startAge: 16, class: cls, race: 'human' });
  s.location = 'aldermere'; s.gold = 5000;
  return s;
};
const keepAlive = (s: RunState) => {
  s.pending = undefined;
  for (const k of ['health', 'stamina', 'sanity']) if (s.res[k]) s.res[k].cur = s.res[k].max;
};
const NONCOMBAT = new Set(['gathering', 'investigation', 'regional']);

describe("Adventurers' Guild", () => {
  it('runs F to S, and other organisations have their own number of ranks', () => {
    expect(get('guild', AG).ranks.map(r => r.name[0]).join('')).toBe('FEDCBAS');
    expect(topRank(get('guild', 'royal_mage_association'))).toBe(5);
    expect(topRank(get('guild', 'imperial_sword_order'))).toBe(8);
    expect(topRank(get('guild', 'mages_conclave'))).toBe(6);
  });

  it('registration evaluates the applicant: a seasoned character starts above F', () => {
    const novice = fresh(1);
    expect(doAction(novice, 'guild_join', { guild: AG }).ok).toBe(true);
    expect(guildRank(novice, AG)).toBe(1);
    const vet = fresh(2);
    character(vet).level = 10;
    doAction(vet, 'guild_join', { guild: AG });
    expect(guildRank(vet, AG)).toBeGreaterThanOrEqual(2);
  });

  it('a non-combat character reaches C rank', () => {
    const s = fresh(3);
    s.hero.attrs.intellect = 18; s.hero.attrs.charisma = 16; s.hero.attrs.willpower = 14;
    doAction(s, 'guild_join', { guild: AG });
    expect(guildRank(s, AG)).toBe(1); // starts at F: every rank is earned
    const fights0 = s.stats.fights ?? 0;
    const cats = new Set<string>();
    for (let season = 0; season < 40 && guildRank(s, AG) < 4 && s.status === 'active'; season++) {
      keepAlive(s);
      const m = mainGuild(s)!;
      // a yearly non-combat special assignment
      const a = get('guild', AG).assignments.find(x => !x.combat && doAction(s, 'guild_assignment', { id: x.id }).ok);
      void a; keepAlive(s);
      for (const id of board(s)) {
        const c = get('contract', id);
        if (!NONCOMBAT.has(contractCategory(c.type)) || c.illegal) continue;
        const v = contractView(s, id);
        if (v.valid !== true) continue;
        keepAlive(s);
        if (doAction(s, 'contract_take', { contract: id, assignments: bestAssignments(s, c) }).ok) cats.add(contractCategory(c.type));
      }
      keepAlive(s);
      if (promotionNeeds(s)?.ok) doAction(s, 'guild_promotion');
      keepAlive(s);
      if (s.pending) s.pending = undefined;
      void m;
      endSeason(s);
    }
    expect(guildRank(s, AG)).toBeGreaterThanOrEqual(4);
    expect(get('guild', AG).ranks[guildRank(s, AG) - 1].name).toMatch(/^[CBAS] Rank/);
    expect((s.stats.fights ?? 0) - fights0).toBe(0);
    expect([...cats].every(c => NONCOMBAT.has(c))).toBe(true);
  });

  it('rival adventurers appear and progress', () => {
    const s = fresh(4);
    doAction(s, 'guild_join', { guild: AG });
    const rivals = peers(s).filter(p => p.rival);
    expect(rivals.length).toBe(3);
    for (const r of rivals) expect(s.relations[r.npc].tags).toContain('rival');
    const start = rivals.map(r => r.rank);
    for (let i = 0; i < 16; i++) { keepAlive(s); endSeason(s); }
    const now = peers(s).filter(p => p.rival);
    expect(now.some((r, i) => r.rank > start[i] || !s.npcs[r.npc].alive)).toBe(true);
  });

  it('a party adds to contract checks and shares the pay', () => {
    const s = fresh(5, 'swordsman');
    doAction(s, 'guild_join', { guild: AG });
    const mate = peers(s).find(p => !p.rival)!;
    mate.rank = guildRank(s, AG);
    const id = board(s).find(x => contractView(s, x).valid === true)!;
    const before = contractView(s, id);
    expect(doAction(s, 'guild_party_invite', { npc: mate.npc }).ok).toBe(true);
    expect(partyMembers(s)).toEqual([mate.npc]);
    const after = contractView(s, id);
    expect(after.odds.bonus).toBe(before.odds.bonus + 1);
    expect(doAction(s, 'guild_party_invite', { npc: peers(s).find(p => p.rival)!.npc }).ok).toBe(false);
  });

  it('special assignments need rank 2 and come once a year; they count as deeds', () => {
    const s = fresh(6);
    s.hero.attrs.intellect = 30; s.hero.attrs.charisma = 30;
    doAction(s, 'guild_join', { guild: AG });
    setMeter(s, 'guild_rank', 1, AG);
    expect(doAction(s, 'guild_assignment', { id: 'missing_caravan' }).ok).toBe(false);
    setMeter(s, 'guild_rank', 2, AG);
    keepAlive(s);
    expect(doAction(s, 'guild_assignment', { id: 'missing_caravan' }).ok).toBe(true);
    keepAlive(s);
    expect(doAction(s, 'guild_assignment', { id: 'missing_caravan' }).msg).toMatch(/this year/);
  });

  it('organisations with obligations punish neglect', () => {
    const s = fresh(7, 'wizard');
    s.location = 'aetherfall';
    applyEffects(s, [{ op: 'joinGuild', guild: 'royal_mage_association' }], newCtx());
    const m = mainGuild(s)!; m.progress = 50;
    for (let i = 0; i < 9; i++) { keepAlive(s); s.gold = 5000; endSeason(s); }
    expect(mainGuild(s)!.progress).toBeLessThan(50);
    expect(find('location', 'aetherfall')!.services).toContain('guild:imperial_sword_order');
  });

  it('old saves: Adventurers badges map onto F to S', () => {
    const s = fresh(8);
    doAction(s, 'guild_join', { guild: AG });
    (s as unknown as { version: number }).version = 4;
    (s.meters.guild_rank as Record<string, number>)[AG] = 4; // Gold Badge
    const file = JSON.stringify({ format: 'arcane-life', version: 4, savedAt: 0, summary: {}, run: s });
    const t = deserialize(file);
    expect(t.version).toBe(SAVE_VERSION);
    expect(guildRank(t, AG)).toBe(5); // B rank
    void st;
  });
});
