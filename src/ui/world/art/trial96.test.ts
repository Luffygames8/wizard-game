import { describe, it, expect } from 'vitest';
import { CHILD_CUT, childRows, heroTrialKey, trialKey, trialRequested, villagerTrial } from './trial96';
import type { Villager } from './villagers';

const npc = (id: string, role: string, young?: boolean): Villager => ({ id, name: id, role, x: 0, y: 0, facing: 's', young });

describe('the 96x144 characters', () => {
  it('draws the characters sharp unless the address turns it off, and keeps the unapproved villager sprites off unless asked for', () => {
    expect(trialRequested('')).toBe('layer'); expect(trialRequested('?test=1')).toBe('layer'); expect(trialRequested('?hd=0')).toBeNull();
    expect(trialRequested('?hd=full')).toBe('full');
    expect(villagerTrial('')).toBe(false); expect(villagerTrial('?hd=0')).toBe(false); expect(villagerTrial('?test=1&hd=1')).toBe(true);
  });
  it('gives named people and the teacher their own sprite, children a classmate, and other grown-ups the stand-in', () => {
    expect(trialKey(npc('hl_miller_odo', 'merchant'))).toBe('odo');
    expect(trialKey(npc('n7', 'scholar', false))).toBe('teacher');
    expect(['curious', 'cheerful']).toContain(trialKey(npc('n8', 'farmer', true)));
    expect(trialKey(npc('n9', 'farmer', false))).toBeNull();
  });
  it('walks the hero one step a tile in every direction, alternating feet, and stands between steps', () => {
    for (const d of ['s', 'w', 'e', 'n']) {
      expect(heroTrialKey(d, null)).toBe(`hero_${d}_idle`);
      expect([0, 1].flatMap(step => [0.2, 0.8].map(f => heroTrialKey(d, { f, step })))).toEqual([`hero_${d}_stepA`, `hero_${d}_idle`, `hero_${d}_stepB`, `hero_${d}_idle`]);
    }
    expect(heroTrialKey('x', null)).toBeNull();
    expect(heroTrialKey('w', null, true)).toBe('child_hero_w_idle');
  });
  it('makes a child frame from the adult one by leaving rows out, never resampling, with the feet where they were', () => {
    const parts = childRows(144), cut = CHILD_CUT.reduce((n, [a, b]) => n + b - a, 0);
    expect(cut).toBe(15);   // five logical pixels
    expect(parts.reduce((n, p) => n + p[1], 0)).toBe(144 - cut);
    const last = parts[parts.length - 1]; expect(last[2] + last[1]).toBe(144);
    for (let i = 1; i < parts.length; i++) expect(parts[i][2]).toBe(parts[i - 1][2] + parts[i - 1][1]);
  });
});
