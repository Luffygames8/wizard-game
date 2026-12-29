import { describe, it, expect } from 'vitest';
import { trialKey, trialRequested } from './trial96';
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
});
