import { it, expect, beforeEach, describe } from 'vitest';
import { actionView, doAction, applyEffects, newCtx, endSeason, evalCond, getMeter, setMeter, type RunState } from '../../core';
import { world, mk, setRel, expert } from './helpers.test-util';
import { soc } from './state';
import { capacity, expertTracks, takeApprentice, lineageDepth, checkLineageWin, lineageTree, members, HERO, trainMember } from './lineage';
import { licenseCost } from './actions';
import { generateNpc } from './npcs';
import { LINEAGE_WIN_SKILL, LINEAGE_WIN_MIN_SEASONS } from './config';
import { hostiles } from './bonds';

beforeEach(world);

function chain(s: RunState, depth: number) {
  let mentor = HERO;
  for (let g = 1; g <= depth; g++) {
    const n = generateNpc(s, { role: 'apprentice', young: true, mentor, generation: g });
    soc(s).appr[n.id] = { track: 'martial', xp: 0, talent: 3, affinities: ['martial'], since: 0, unpaid: 0 };
    mentor = n.id;
  }
}
function found(s: RunState) {
  s.gold = 100000; setMeter(s, 'influence', 1000);
  expect(doAction(s, 'social_found', { kind: 'dojo' }).ok).toBe(true);
}

describe('apprentices (§14)', () => {
  it('need Expert in some track; capacity grows with rank and founding', () => {
    const s = mk(); s.gold = 1000;
    expect(actionView(s, 'appr_take', {}).why).toMatch(/Expert/);
    expert(s, 'martial', 4);
    expect(expertTracks(s)).toEqual([]);           // martial needs 5
    expert(s, 'alchemy', 4);
    expect(capacity(s)).toBe(1);
    s.sys.progress = {}; expert(s, 'school:fire', 6);
    expect(capacity(s)).toBe(3);
    s.sys.progress = {}; expert(s, 'smithing', 4);
    expect(expertTracks(s)[0].skill).toBe('smith');
    expect(capacity(s)).toBe(1);
    found(s);
    expect(capacity(s)).toBe(3);
    expect(s.flags.founded).toBe('Town Dojo');
  });
  it('take, teach (diminishing), capacity limit, apprentices condition', () => {
    const s = mk(); s.gold = 1000; expert(s);
    expect(doAction(s, 'appr_take', {}).ok).toBe(true);
    const id = Object.keys(soc(s).appr)[0];
    expect(s.npcs[id]).toMatchObject({ mentor: HERO, generation: 1 });
    expect(evalCond(s, { apprentices: { min: 1 } })).toBe(true);
    expect(actionView(s, 'appr_take', {}).why).toMatch(/No room/);
    const xps: number[] = [];
    for (let i = 0; i < 4; i++) { const before = soc(s).appr[id].xp + 1000 * (s.npcs[id].skills.martial); doAction(s, 'appr_teach', { npc: id }); xps.push(soc(s).appr[id].xp + 1000 * s.npcs[id].skills.martial - before); }
    expect(xps[0]).toBeGreaterThan(0);
    expect(xps[3]).toBeLessThan(xps[0]);
  });
  it('apprentice op takes the event NPC if they know you', () => {
    const s = mk(); expert(s); setRel(s, 'mira', 10);
    s.npcs.mira.skills = { 'school:fire': 1 };
    applyEffects(s, [{ op: 'apprentice', npc: '$npc' }], newCtx({ npc: 'mira' }));
    expect(soc(s).appr.mira).toBeDefined();
  });
  it('an apprentice cannot outgrow their teacher by more than one rank', () => {
    const s = mk(); expert(s);
    const n = takeApprentice(s)!;
    trainMember(s, n.id, 100000);
    expect(n.skills.martial).toBe(6);
    expect(soc(s).appr[n.id].famous).toBe(true);
    expect(getMeter(s, 'fame')).toBeGreaterThan(0);
  });
  it('placements: guild earns Influence each season; unpaid stipends cost loyalty', () => {
    const s = mk(); expert(s); s.gold = 1000;
    const n = takeApprentice(s)!; n.skills.martial = 3;
    doAction(s, 'appr_guild', { npc: n.id });
    const inf = getMeter(s, 'influence');
    endSeason(s);
    expect(getMeter(s, 'influence')).toBeGreaterThan(inf);
    s.gold = 0;
    const loyal = s.relations[n.id].loyalty;
    endSeason(s);
    expect(s.relations[n.id].loyalty).toBeLessThan(loyal);
  });
  it('license costs more in wealthier cities and the capital; vouching halves Influence', () => {
    const s = mk(); expert(s);
    const town = licenseCost(s);
    s.location = 'capital';
    const cap = licenseCost(s);
    expect(cap.influence).toBeGreaterThan(town.influence * 2);
    expect(cap.gold).toBeGreaterThan(town.gold);
    s.location = 'town'; setRel(s, 'sir_bram', 45);
    doAction(s, 'social_vouch', { npc: 'sir_bram' });
    expect(licenseCost(s).influence).toBe(Math.round(town.influence / 2));
  });
});

describe('lineage win (3 generations)', () => {
  it('requires a founded institution and 3 generations below you', () => {
    const s = mk(); expert(s);
    chain(s, 3);
    expect(lineageDepth(s)).toBe(3);
    checkLineageWin(s);
    expect(s.status).toBe('active');
    found(s);
    // Phase 4: generation 3 must reach real skill and the institution must have stood LINEAGE_WIN_MIN_SEASONS
    expect(s.status).toBe('active');
    const g3 = members(s).find(n => n.generation === 3)!;
    g3.skills.martial = LINEAGE_WIN_SKILL;
    checkLineageWin(s);
    expect(s.status).toBe('active');          // institution too young
    soc(s).institution!.founded -= LINEAGE_WIN_MIN_SEASONS;
    checkLineageWin(s);
    expect(s.status).toBe('active'); // Phase 11: the win is secured, not the end of the life
    expect(s.victory?.path).toBe('founder_lineage');
  });
  it('a defected link cuts the branch', () => {
    const s = mk(); expert(s); chain(s, 3);
    const gen1 = members(s).find(n => n.generation === 1)!;
    soc(s).appr[gen1.id].defected = true;
    expect(lineageDepth(s)).toBe(0);
    expect(lineageTree(s)).toEqual([]);
  });
  it('emerges from play: apprentices grow and take their own apprentices', () => {
    // Phase 4: slower (SKILL_XP 40/level, rarer sub-apprentices, gen-3 must reach skill 4, institution ≥ 20 seasons),
    // so the loop re-takes an apprentice if one is lost and always advances the clock.
    const s = mk(5); expert(s, 'martial', 7); s.gold = 1e6; found(s);
    let seasons = 0;
    while (!s.victory && s.status === 'active' && seasons < 200) {
      for (const m of members(s)) { m.personality = ['loyal', 'kind']; m.morality = 50; m.honor = 50; if (s.relations[m.id]) s.relations[m.id].loyalty = 100; }
      const n = members(s).find(m => m.mentor === HERO) ?? takeApprentice(s);
      const turn = s.clock.turn;
      if (n) doAction(s, 'appr_teach', { npc: n.id, season: true });
      if (s.status === 'active' && s.clock.turn === turn) endSeason(s);
      seasons++;
    }
    expect(s.victory?.path).toBe('founder_lineage');
    expect(seasons).toBeGreaterThan(40);       // a long project even with a whole season of teaching every season
    expect(seasons).toBeLessThan(200);
  });
});

describe('risks & hostiles', () => {
  it('betray op: apprentice defects, gold stolen', () => {
    const s = mk(); expert(s); s.gold = 100;
    const n = takeApprentice(s)!;
    applyEffects(s, [{ op: 'betray', npc: n.id }]);
    expect(soc(s).appr[n.id].defected).toBe(true);
    expect(s.gold).toBeLessThan(100);
    expect(s.relations[n.id].tags).toContain('betrayed');
  });
  it('enemies act against you; nemeses send assassins and never pact with a calamity (there is none)', () => {
    const s = mk(); setRel(s, 'mira', -90, 0); s.npcs.mira.personality = ['vengeful'];
    let hp = s.res.health.cur; let assassins = 0;
    for (let i = 0; i < 120; i++) { const q = s.queue.length; hostiles(s); assassins += s.queue.length - q; s.res.health.cur = hp; }
    expect(s.relations.mira.tags).not.toContain('calamity_pact');
    expect(assassins + s.log.filter(l => /assassins/.test(l.text)).length).toBeGreaterThan(0);
    hp = 0;
  });
  it('rivals challenge duels which you can answer', () => {
    const s = mk(); setRel(s, 'sir_bram', -50);
    for (let i = 0; i < 60 && !s.flags.duel_challenge; i++) hostiles(s);
    expect(s.flags.duel_challenge).toBe('sir_bram');
    expect(doAction(s, 'social_duel', { npc: 'sir_bram', accept: false }).ok).toBe(true);
    expect(getMeter(s, 'honor')).toBeLessThan(0);
  });
});
