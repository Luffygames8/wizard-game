/** Which panel is really on screen. Pure, so the lock-up rule can be tested without a browser. */
import type { RunState } from '../../core';
import { interact } from '../../systems/spatial';

export type Panel = { kind: 'interact' } | { kind: 'gate'; to: string } | { kind: 'places' } | null;
export type Inter = ReturnType<typeof interact>;

export const safeInteractAt = (c: RunState): Inter => { try { return interact(c); } catch { return { kind: 'none' } as Inter; } };

/** An interact panel with nothing in front of the hero shows nothing (an NPC walked off at a schedule change), so it must not keep the controls shut. */
export const livePanel = (panel: Panel, s: RunState): Panel => (panel?.kind === 'interact' && safeInteractAt(s).kind === 'none' ? null : panel);
