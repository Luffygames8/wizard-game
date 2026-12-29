import { describe, it, expect } from 'vitest';
import { heroTrialKey, trialKey, trialRequested } from './trial96';
import type { Villager } from './villagers';

const npc = (id: string, role: string, young?: boolean): Villager => ({ id, name: id, role, x: 0, y: 0, facing: 's', young });

describe('the 96x144 sprite trial', () => {
  it('is off unless asked for in the address', () => {
    expect(trialRequested('')).toBeNull(); expect(trialRequested('?test=1')).toBeNull(); expect(trialRequested('?hd=0')).toBeNull();
    expect(trialRequested('?test=1&hd=1')).toBe('layer'); expect(trialRequested('?hd=full')).toBe('full');
  });
  it('gives named people and the teacher their own sprite, children a classmate, and other grown-ups the stand-in', () => {
    expect(trialKey(npc('hl_miller_odo', 'merchant'))).toBe('odo');
    expect(trialKey(npc('n7', 'scholar', false))).toBe('teacher');
    expect(['curious', 'cheerful']).toContain(trialKey(npc('n8', 'farmer', true)));
    expect(trialKey(npc('n9', 'farmer', false))).toBeNull();
  });
  it('gives the hero side walk frames in the normal step rhythm, and leaves the directions without frames to the normal art', () => {
    expect(heroTrialKey('w', null)).toBe('heroLeft'); expect(heroTrialKey('e', { f: 0.2, step: 1 })).toBe('heroRightB');
    expect(heroTrialKey('e', { f: 0.2, step: 2 })).toBe('heroRightA'); expect(heroTrialKey('w', { f: 0.8, step: 2 })).toBe('heroLeft');
    expect(heroTrialKey('n', null)).toBeNull(); expect(heroTrialKey('s', { f: 0.1, step: 1 })).toBeNull(); expect(heroTrialKey('s', null)).toBe('hero');
  });
});
