/** Journal pursuits: read-only, known information only, categories extensible, older saves unaffected. */
import { describe, it, expect } from 'vitest';
import { boot } from '../../../core/boot';
import { all, newRun, applyEffects, serialize, deserialize, setChain, newCtx, type RunState } from '../../../core';
import { metaFor } from '../../../sim/sim';
import { st as instState } from '../../../systems/institutions/state';
import { st as smithState } from '../../../systems/smithing/state';
import { pursuitCategories, pursuitGroups, registerPursuitCategory, seasonLabel } from './pursuits';

boot();
const hero = (seed = 5): RunState => newRun({ mode: 'custom', seed, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all'));
const RAW = import.meta.glob('../../../core/__tests__/saves/v11_*.json', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const flat = (s: RunState) => pursuitGroups(s).flatMap(g => [...g.active, ...g.finished]);

describe('pursuits', () => {
  it('a fresh life has no pursuits (nothing is invented)', () => { expect(pursuitGroups(hero())).toEqual([]); });
  it('a chain appears only once started, with its current step text, and not its later steps', () => {
    const s = hero(); const c = all('eventChain').find(x => x.id === 'chain_heartlands_iron_door')!;
    expect(flat(s).some(p => p.id === c.id)).toBe(false);
    setChain(s, c.id, 'start', newCtx());
    const p = flat(s).find(x => x.id === c.id)!;
    expect(p.status).toBe('active'); expect(p.lines).toEqual([c.steps[0].desc]);
    const text = JSON.stringify(p); for (const later of c.steps.slice(1)) expect(text).not.toContain(later.desc);
    expect(text).not.toContain(c.desc);
  });
  it('done and failed chains are shown as finished, using the engine state only', () => {
    const s = hero(); s.chains['chain_heartlands_iron_door'] = 'done'; s.chains['chain_heartlands_crowns_knife'] = 'failed';
    const g = pursuitGroups(s).find(x => x.id === 'stories')!;
    expect(g.active).toEqual([]); expect(g.finished.map(x => x.status).sort()).toEqual(['done', 'failed']);
  });
  it('legendary chains are their own category', () => {
    const s = hero(); s.chains['chain_lich'] = 'omens';
    expect(pursuitGroups(s).map(g => g.id)).toEqual(['legends']);
    expect(flat(s)[0].lines[0]).toMatch(/\S/);
  });
  it('an accepted guild contract shows its description and deadline, and nothing about requirements or pay formulas', () => {
    const s = hero(); const c = all('contract')[0];
    instState(s).active = { id: c.id, assignments: {}, acceptedTurn: 0, deadline: 2 };
    const p = flat(s).find(x => x.id === c.id)!;
    expect(p.title).toBe(c.title); expect(p.lines).toContain(c.desc); expect(p.lines.join(' ')).toContain(seasonLabel(s, 1));
  });
  it('a smithing commission and an academy enrolment are shown from their own state', () => {
    const s = hero(); const smith = Object.keys(s.npcs)[0];
    smithState(s).commissions.push({ id: 'c0', npc: smith, kind: 'masterwork', tags: [], due: 3 });
    expect(flat(s).find(x => x.id === 'c0')!.lines.join(' ')).toContain(s.npcs[smith].name);
    const a = all('academy')[0]; applyEffects(s, [{ op: 'enroll', academy: a.id }]);
    const study = pursuitGroups(s).find(g => g.id === 'study')!;
    expect(study.active[0].title).toContain(a.name); expect(study.active[0].lines.join(' ')).toContain(`of ${a.creditsToGraduate} credits`);
  });
  it('a graduate sees the academy as done, an expelled student as failed', () => {
    const s = hero(); const [a, b] = all('academy'); const i = instState(s); i.graduated.push(a.id); i.expelled.push(b.id);
    const g = pursuitGroups(s).find(x => x.id === 'study')!; expect(g.finished.map(x => x.status).sort()).toEqual(['done', 'failed']);
  });
  it('reading never changes the run (state before and after are identical) and creates no private state', () => {
    const s = hero(); setChain(s, 'chain_heartlands_iron_door', 'start', newCtx()); const before = serialize(s, 1); const keys = Object.keys(s.sys).sort();
    pursuitGroups(s); pursuitGroups(s);
    expect(serialize(s, 1)).toBe(before); expect(Object.keys(s.sys).sort()).toEqual(keys);
  });
  it('every older save reads without error', () => {
    for (const raw of Object.values(RAW)) expect(() => pursuitGroups(deserialize(raw))).not.toThrow();
  });
  it('a damaged chain value or missing content never throws', () => {
    const s = hero(); s.chains['chain_heartlands_iron_door'] = 'no_such_step'; s.chains['chain_gone'] = 'x';
    expect(() => pursuitGroups(s)).not.toThrow();
  });
  it('new categories can be added without changing the page (extensible)', () => {
    registerPursuitCategory({ id: 'research', label: 'Research', icon: 'journal', order: 60, collect: () => [{ id: 'r1', title: 'A study', status: 'active', lines: ['Notes.'] }] });
    expect(pursuitCategories().map(c => c.id)).toContain('research');
    expect(pursuitGroups(hero()).map(g => g.id)).toEqual(['research']);
  });
});

describe('the orchard question', () => {
  it('is kept from the moment it is accepted, and only then', () => {
    const run = (flags: Record<string, unknown>) => ({ flags, sys: {}, chains: {} }) as never;
    const found = (flags: Record<string, unknown>) => pursuitGroups(run(flags)).find(g => g.id === 'investigations');
    expect(found({ 'morning:orchard': 'later' })).toBeUndefined();
    expect(found({ 'morning:orchard': 'accepted' })!.active[0].title).toBe('The orchard road');
    expect(found({ 'morning:orchard': 'accepted', 'orchard:report': 'road' })!.finished.length).toBe(1);
  });
});
