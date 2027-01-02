import { it, expect, beforeEach, describe } from 'vitest';
import { addRel, relation } from '../../core';
import {
  actionView, doAction, registerEffect, startEvent, registerContent, evalCond, applyEffects, newCtx, setMeter, endSeason, validateContent,
  capabilityOptions, COMBAT, getMeter, type RunState,
} from '../../core';
import { world, mk, setRel } from './helpers.test-util';
import { soc } from './state';
import { betrayChance, betrayalRoll, decay, hostileDecks } from './bonds';
import { meetsTier } from './tiers';
import { companionStats } from './index';

beforeEach(world);
const ok = (s: RunState, id: string, p?: unknown) => actionView(s, id, p).ok;

describe('population & resolver', () => {
  it('instantiates content NPCs and generates residents per settlement, deterministically', () => {
    const a = mk(7), b = mk(7);
    expect(a.npcs.sir_bram.name).toBe('Sir Bram');
    expect(a.relations.sir_bram.value).toBe(10);
    const gen = Object.values(a.npcs).filter(n => n.generated && !n.echo);
    expect(gen.filter(n => n.location === 'town')).toHaveLength(2);
    expect(gen.filter(n => n.location === 'capital')).toHaveLength(3);
    expect(gen.map(n => n.name + n.role)).toEqual(Object.values(b.npcs).filter(n => n.generated && !n.echo).map(n => n.name + n.role));
    for (const n of gen) { expect(n.personality).toHaveLength(2); expect(Object.keys(n.skills).length).toBeGreaterThan(0); }
  });
  it('resolver: create:true makes a fresh NPC matching role/faction/minRel', () => {
    const s = mk();
    registerContent('event', [{ id: 'stranger', title: 'S', text: 't', decks: ['any'], kind: 'npc', npc: { role: 'sailor', faction: 'order', create: true, minRel: 25 }, choices: [{ text: 'Hi', outcomes: [{ text: 'ok', effects: [{ op: 'rel', npc: '$npc', amount: 1 }] }] }] }]);
    const before = Object.keys(s.npcs).length;
    startEvent(s, 'stranger');
    const id = s.pending!.npc!;
    expect(Object.keys(s.npcs).length).toBe(before + 1);
    expect(s.npcs[id]).toMatchObject({ role: 'sailor', faction: 'order', location: s.location });
    expect(s.relations[id].value).toBe(25);
    expect(soc(s).transient[id]).toBeDefined();
  });
  it('resolver filters by role, here and relation; ids instantiate lazily', () => {
    const s = mk();
    registerContent('event', [{ id: 'k', title: 'K', text: 't', decks: ['any'], kind: 'npc', npc: { role: 'knight', here: true, minRel: 5 }, choices: [{ text: 'x', outcomes: [{ text: 'o' }] }] }]);
    startEvent(s, 'k');
    expect(s.pending!.npc).toBe('sir_bram');
    s.pending = undefined;
    s.relations.sir_bram.value = 0;
    registerContent('event', [{ id: 'k2', title: 'K', text: 't', decks: ['any'], kind: 'npc', npc: { role: 'knight', minRel: 5 }, choices: [{ text: 'x', outcomes: [{ text: 'o' }] }] }]);
    startEvent(s, 'k2');
    expect(s.pending!.npc).toBeUndefined();
    delete s.npcs.mira;
    registerContent('event', [{ id: 'm', title: 'M', text: 't', decks: ['any'], kind: 'npc', npc: { id: 'mira' }, choices: [{ text: 'x', outcomes: [{ text: 'o' }] }] }]);
    s.pending = undefined; startEvent(s, 'm');
    expect(s.pending!.npc).toBe('mira');
  });
  it('unmet transient NPCs are pruned', () => {
    const s = mk();
    registerContent('event', [{ id: 'st', title: 'S', text: 't', decks: ['any'], kind: 'npc', npc: { create: true }, choices: [{ text: 'x', outcomes: [{ text: 'o' }] }] }]);
    startEvent(s, 'st'); const id = s.pending!.npc!; s.pending = undefined;
    for (let i = 0; i < 13; i++) endSeason(s);
    expect(s.npcs[id]).toBeUndefined();
  });
});

describe('ops & conditions', () => {
  it('meetNpc meets an existing NPC or generates one by role and binds $npc', () => {
    const s = mk();
    const ctx = newCtx();
    applyEffects(s, [{ op: 'meetNpc', npc: 'mira' }], ctx);
    expect(s.relations.mira.tags).toContain('met');
    expect(s.relations.mira.value).toBe(6);
    const c2 = newCtx();
    applyEffects(s, [{ op: 'meetNpc', role: 'healer' }, { op: 'rel', npc: '$npc', amount: 20 }], c2);
    expect(s.npcs[c2.npc!].role).toBe('healer');
    expect(s.relations[c2.npc!].value).toBe(26);
  });
  it('relTier: positive is "at least", negative is "at least as hostile"; $npc and role work', () => {
    const s = mk();
    setRel(s, 'mira', 35);
    expect(evalCond(s, { relTier: { npc: 'mira', min: 'friend' } })).toBe(true);
    expect(evalCond(s, { relTier: { npc: 'mira', min: 'close_friend' } })).toBe(false);
    expect(evalCond(s, { relTier: { npc: '$npc', min: 'friend' } }, newCtx({ npc: 'mira' }))).toBe(true);
    expect(evalCond(s, { relTier: { role: 'scholar', min: 'friend' } })).toBe(true);
    setRel(s, 'sir_bram', -65);
    expect(evalCond(s, { relTier: { npc: 'sir_bram', min: 'rival' } })).toBe(true);
    expect(evalCond(s, { relTier: { npc: 'sir_bram', min: 'nemesis' } })).toBe(false);
    expect(meetsTier('stranger', 'wary')).toBe(false);
  });
  it('content using the ops/conds validates', () => {
    registerContent('event', [{ id: 'v', title: 'V', text: 't', decks: ['any'], kind: 'npc', cond: { relTier: { role: 'knight', min: 'friend' }, apprentices: { min: 1 } },
      choices: [{ text: 'x', outcomes: [{ text: 'o', effects: [{ op: 'meetNpc', role: 'smith' }, { op: 'apprentice', npc: '$npc' }, { op: 'betray', npc: '$npc' }] }] }] }]);
    expect(validateContent().filter(i => i.id === 'v')).toEqual([]);
    registerContent('event', [{ id: 'bad', title: 'V', text: 't', decks: ['any'], kind: 'npc', cond: { relTier: { min: 'bestie' } }, choices: [{ text: 'x', outcomes: [{ text: 'o' }] }] }]);
    expect(validateContent().some(i => i.id === 'bad')).toBe(true);
  });
});

describe('tier unlock gating (§13)', () => {
  it('each tier unlocks its actions and not before', () => {
    const s = mk();
    registerEffect('martialXp', () => {}, { override: true });
    registerEffect('schoolXp', () => {}, { override: true });
    const steps: [number, string, object][] = [
      [6, 'social_rumors', { npc: 'sir_bram' }], [21, 'social_spar', { npc: 'sir_bram' }], [21, 'social_borrow', { npc: 'sir_bram' }],
      [41, 'social_companion', { npc: 'sir_bram' }], [41, 'social_introduce', { npc: 'sir_bram' }], [41, 'social_vouch', { npc: 'sir_bram' }],
      [61, 'social_learn', { npc: 'sir_bram' }], [61, 'social_secrets', { npc: 'sir_bram' }], [81, 'social_lend_influence', { npc: 'sir_bram' }], [81, 'social_custodian', { npc: 'sir_bram' }],
    ];
    for (const [v, id, p] of steps) {
      setRel(s, 'sir_bram', v - 2);
      expect(ok(s, id, p), `${id} below tier`).toBe(false);
      setRel(s, 'sir_bram', v);
      expect(ok(s, id, p), `${id} at tier: ${actionView(s, id, p).why}`).toBe(true);
    }
    s.flags.hunted = true; expect(ok(s, 'social_shelter', { npc: 'sir_bram' })).toBe(true);
    s.npcs.sir_bram.location = 'woods';
    expect(actionView(s, 'social_spar', { npc: 'sir_bram' }).why).toMatch(/not here/);
  });
  it('sparring feeds the owning system with source "sparring" and diminishing returns', () => {
    const s = mk(); setRel(s, 'sir_bram', 30);
    const got: number[] = [];
    registerEffect('martialXp', (_s, e, c) => { expect(e.source).toBe('sparring'); got.push(e.amount * c.scale); }, { override: true });
    for (let i = 0; i < 4; i++) { s.res.stamina.cur = 50; expect(doAction(s, 'social_spar', { npc: 'sir_bram' }).ok).toBe(true); }
    expect(got[1]).toBeLessThan(got[0]); expect(got[3]).toBeLessThan(got[2]);
  });
  it('mentor (Confidant) teaches only what they know better than you', () => {
    const s = mk(); setRel(s, 'mira', 70);
    const calls: string[] = [];
    registerEffect('schoolXp', (_s, e) => calls.push(`${e.school}:${e.source}`), { override: true });
    registerEffect('learnSchool', (_s, e) => calls.push(`learn:${e.school}`), { override: true });
    expect(doAction(s, 'social_learn', { npc: 'mira' }).ok).toBe(true);
    expect(calls).toEqual(['learn:fire', 'fire:mentor']);
  });
  it('borrow and repay; unpaid debt sours the friendship', () => {
    const s = mk(); setRel(s, 'sir_bram', 30); s.gold = 0;
    doAction(s, 'social_borrow', { npc: 'sir_bram' });
    expect(s.gold).toBe(35);
    expect(ok(s, 'social_borrow', { npc: 'sir_bram' })).toBe(false);
    const before = s.relations.sir_bram.value;
    for (let i = 0; i < 10; i++) endSeason(s);
    expect(s.relations.sir_bram.value).toBeLessThan(before - 5);
    s.gold = 100;
    expect(doAction(s, 'social_repay', { npc: 'sir_bram' }).ok).toBe(true);
    expect(soc(s).debts.sir_bram).toBeUndefined();
  });
  it('rumors can reveal a hidden location', () => {
    const s = mk(); setRel(s, 'mira', 60);
    let found = false;
    for (let i = 0; i < 30 && !found; i++) { soc(s).cd = {}; doAction(s, 'social_rumors', { npc: 'mira' }); found = s.discovered.includes('ruin'); s.location = 'town'; }
    expect(found).toBe(true);
  });
  it('introductions raise faction reputation once; vouch sets flags', () => {
    const s = mk(); setRel(s, 'sir_bram', 45);
    doAction(s, 'social_introduce', { npc: 'sir_bram' });
    expect(getMeter(s, 'reputation', 'faction:order')).toBeGreaterThan(0);
    expect(ok(s, 'social_introduce', { npc: 'sir_bram' })).toBe(false);
    doAction(s, 'social_vouch', { npc: 'sir_bram' });
    expect(s.flags.vouched).toBe('sir_bram');
  });
  it('friends are contract allies; companions fight beside you; sworn allies harder', () => {
    const s = mk(); setRel(s, 'sir_bram', 45); setRel(s, 'mira', 10);
    expect(capabilityOptions(s, { ally: { role: 'knight' } }).map(o => o.id)).toEqual(['ally:sir_bram']);
    expect(capabilityOptions(s, { ally: { minTier: 'acquaintance' } }).map(o => o.id).sort()).toEqual(['ally:mira', 'ally:sir_bram']);
    doAction(s, 'social_companion', { npc: 'sir_bram' });
    const p = COMBAT.find(c => c.id === 'social')!;
    const allies = p.allies!(s, { enemy: 'x', chosen: [] });
    expect(allies[0]).toMatchObject({ id: 'npc:sir_bram', kind: 'companion' });
    const base = companionStats(s, 'sir_bram').atk;
    setRel(s, 'sir_bram', 90);
    expect(companionStats(s, 'sir_bram').atk).toBeGreaterThan(base);
    expect(p.allies!(s, { enemy: 'x', chosen: [] })[0].abilities).toContain('fights_to_death');
  });
});

describe('relationship dynamics', () => {
  it('NPCs react to the meters they value (and dislike)', () => {
    const s = mk(); setRel(s, 'sir_bram', 10); setRel(s, 'mira', 10);
    setMeter(s, 'honor', 20);
    expect(s.relations.sir_bram.value).toBe(15);
    setMeter(s, 'infamy', 20);
    expect(s.relations.mira.value).toBe(5);
  });
  it('neglect decay: drifts toward 0 only after the grace period; loyal NPCs fade slower', () => {
    const s = mk(); setRel(s, 'sir_bram', 30); setRel(s, 'mira', 30); setRel(s, s.npcs.sir_bram.id, 30);
    s.npcs.mira.personality = ['curious'];
    for (let i = 0; i < 4; i++) endSeason(s);
    expect(s.relations.mira.value).toBe(30);
    for (let i = 0; i < 4; i++) endSeason(s);
    expect(s.relations.mira.value).toBe(22);
    expect(s.relations.sir_bram.value).toBe(26);
  });
  it('goodwill from errands alone leaves loyalty unset, which is not a reason to betray', () => {
    const s = mk(); s.flags['opening:life'] = true; addRel(s, 'mira', 20);
    expect(relation(s, 'mira')).toMatchObject({ loyalty: 0, tags: [] });
    s.gold = 5000;
    const n = s.npcs.mira, kind = { ...n, personality: ['honest'] };
    expect(betrayChance(s, kind)).toBe(0);
  });
  it('neglect alone never makes a home-town neighbour disloyal', () => {
    const s = mk(); s.flags['opening:life'] = true; s.npcs.mira.location = 'millbrook'; s.npcs.mira.personality = ['greedy']; s.gold = 5000;
    setRel(s, 'mira', 60, 27); s.clock.turn += 40;
    for (let i = 0; i < 30; i++) decay(s);
    expect(s.relations.mira.loyalty).toBe(25);
    expect(betrayChance(s, s.npcs.mira)).toBe(0);
  });
  it('betrayal is deterministic and needs low loyalty plus incentive', () => {
    const s = mk(); setRel(s, 'mira', 30, 80);
    s.npcs.mira.personality = ['greedy', 'scheming'];
    expect(betrayChance(s, s.npcs.mira)).toBe(0);
    s.relations.mira.loyalty = 5; s.gold = 1000;
    expect(betrayChance(s, s.npcs.mira)).toBeGreaterThan(0.1);
    const a = structuredClone(s), b = structuredClone(s);
    const outcomes = [a, b].map(x => { for (let i = 0; i < 20; i++) betrayalRoll(x); return [x.gold, x.relations.mira.value, x.rng]; });
    expect(outcomes[0]).toEqual(outcomes[1]);
    expect(a.relations.mira.tags).toContain('betrayed');
    expect(a.gold).toBeLessThan(1000);
    expect(a.relations.mira.value).toBeLessThanOrEqual(-45);
  });
  it('hostile tiers expose deck keys', () => {
    const s = mk(); setRel(s, 'sir_bram', -50); setRel(s, 'mira', -90);
    expect(hostileDecks(s).sort()).toEqual(['nemesis', 'nemesis:mira', 'rival', 'rival:sir_bram']);
  });
});
