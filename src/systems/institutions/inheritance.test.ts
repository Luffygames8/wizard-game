/** S13.1: a degree is the graduate's own. A successor knows of it and does not have it. */
import { describe, expect, it } from 'vitest';
import { boot } from '../../core/boot';
import { newRun } from '../../core/run';
import { endSeason } from '../../core/clock';
import { applyEffects, newCtx } from '../../core/effects';
import { serialize, deserialize } from '../../core/save';
import { evalCond } from '../../core/conditions';
import { find } from '../../core';
import { st } from './state';
import { PERSONAL_DEEDS } from '../succession';
import { settleInheritance } from './inheritance';
import { campusOf, campusDef } from './campus';
import { career, student, ID } from './campus.testkit';

boot();
const heir = () => { const s = newRun({ mode: 'custom', seed: 5, startAge: 20, class: 'wizard', race: 'human' }); s.flags.successor_of = 'Old Master'; return s; };
const inherited = { graduated: true, 'graduated:ossuary_athenaeum': true, 'capstone:ossuary_athenaeum': true, graduation_rank: 'honours', 'expelled:anvil_college': true, dropout: true, 'dropout:skald_dojo': true };

describe('a successor and another person’s schooling', () => {
  it('keeps it as family history and not as their own, on an older save too', () => {
    let s = heir(); Object.assign(s.flags, inherited);
    s = deserialize(serialize(s, 1));
    endSeason(s);
    for (const k of Object.keys(inherited)) { expect(s.flags[k], k).toBeUndefined(); expect(s.flags[`family:${k}`], k).toBeDefined(); }
    expect(evalCond(s, { flag: 'graduated:ossuary_athenaeum' })).toBe(false);
  });
  it('leaves what the successor earned themselves', () => {
    const s = heir(); Object.assign(s.flags, inherited);
    st(s).graduated = ['ossuary_athenaeum'];
    settleInheritance(s);
    expect(s.flags['graduated:ossuary_athenaeum']).toBe(true);
    expect(s.flags['capstone:ossuary_athenaeum']).toBe(true);
    expect(s.flags.graduation_rank).toBe('honours');
    expect(s.flags.dropout).toBeUndefined();
    const before = serialize(s, 1); settleInheritance(s); expect(serialize(s, 1)).toBe(before);
  });
  it('takes back a mastership and entrance favours that came with the flags', () => {
    const s = heir(); Object.assign(s.flags, { 'guild_leader:adventurers_guild': true, 'sponsor:ossuary_athenaeum': true, 'recommendation:someone': true });
    settleInheritance(s);
    for (const k of ['guild_leader:adventurers_guild', 'sponsor:ossuary_athenaeum', 'recommendation:someone']) expect(s.flags[k], k).toBeUndefined();
  });
  it('lets no title or permission of the dead mentor count as a successor’s', () => {
    for (const k of ['guild_leader:x', 'guild_expelled:x', 'magic:access:void', 'magic:mentor:fire', 'studied:tome', 'vouched', 'vouch:a', 'great_deed', 'tamed_primordial', 'guild_trial:blades']) expect(PERSONAL_DEEDS.test(k), k).toBe(true);
    for (const k of ['license:capital', 'family:graduated:x', 'shrine_bath']) expect(PERSONAL_DEEDS.test(k), k).toBe(false);
  });
  it('changes nothing for anyone who is not a successor', () => {
    const s = newRun({ mode: 'custom', seed: 6, startAge: 20, class: 'wizard', race: 'human' });
    applyEffects(s, [{ op: 'flag', id: 'graduated' }], newCtx());
    const before = serialize(s, 1); settleInheritance(s); expect(serialize(s, 1)).toBe(before);
  });
});

describe('a successor’s own year at the Ossuary', () => {
  it('has a new roommate and scenes that name none of the old year', () => {
    const first = student(9);
    const heirs = student(10);
    // the predecessor's year is already in the world
    for (const id of Object.values(campusOf(first)!.cohort)) heirs.npcs[id] = { ...first.npcs[id] };
    delete (st(heirs) as { campus?: unknown }).campus;
    const C = campusOf(career(heirs, {}, x => !!campusOf(x), 1))!;
    expect(Object.entries(C.cohort).every(([slot, id]) => id !== `${ID}:${slot}`)).toBe(true);
    const done = career(heirs, { pursuit: 'friends' });
    const seen = campusOf(done)!.seen;
    expect(seen).toContain('oss_new_room');
    expect(seen.filter(e => e.startsWith('oss_new_')).length).toBeGreaterThanOrEqual(5);
    // no scene a newcomer's year is given speaks of anyone from the old one
    const old = campusDef(ID)!.students.map(p => p.name.split(' ')[0]);
    for (const id of seen) { const text = JSON.stringify(find('event', id)); for (const n of old) expect(text, `${id} names ${n}`).not.toContain(n); }
  });
  it('offers none of them to the first year', () => {
    const seen = campusOf(career(student(11), { pursuit: 'friends' }))!.seen;
    expect(seen.filter(e => e.startsWith('oss_new_'))).toEqual([]);
  });
});

describe('a capstone and a patron are the person’s own', () => {
  it('moves a capstone nobody graduated from, and keeps one that is the hero’s', () => {
    const s = heir(); s.flags['capstone:royal_arcanum'] = true; settleInheritance(s);
    expect(s.flags['capstone:royal_arcanum']).toBeUndefined();
    const own = heir(); own.flags['capstone:royal_arcanum'] = true; st(own).dropouts.push('royal_arcanum'); settleInheritance(own);
    expect(own.flags['capstone:royal_arcanum']).toBe(true);
  });
});

