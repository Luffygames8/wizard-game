/**
 * The shared dialogue box as the game uses it: an NPC conversation, plain narration, a dungeon room, the delve report and the victory prompt are all
 * drawn by the same component; differences are data. Rendered to static markup (no browser needed); clicking and the pad are covered by the smoke run.
 */
import { describe, it, expect } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { boot } from '../../core/boot';
import { all, newRun, startEvent, type RunState } from '../../core';
import { metaFor } from '../../sim/sim';
import { ds } from '../../systems/dungeons';
import { startDelve, advance } from '../../systems/dungeons/delve';
import EventModal, { VictoryCard } from './EventModal';

boot();
const hero = (): RunState => newRun({ mode: 'custom', seed: 4, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all'));
const noop = () => undefined;
const render = (s: RunState) => renderToStaticMarkup(createElement(EventModal, { s, onChoose: noop, onClose: noop, onDecline: noop, onRoom: noop, onRoomClose: noop, onReport: noop }));

describe('shared dialogue box', () => {
  it('an NPC conversation shows the name, a portrait slot and a bond tier WORD, never the number', () => {
    const s = hero(); const ev = all('event').find(e => e.id.startsWith('talk') || (e as { npc?: string }).npc)!;
    const npcId = Object.keys(s.npcs)[0]; s.relations[npcId] = { value: 37 } as RunState['relations'][string];
    startEvent(s, ev.id, npcId);
    const html = render(s);
    expect(html).toContain(s.npcs[npcId].name); expect(html).toContain('portrait-slot');
    expect(html).toMatch(/Bond: (Friend|Acquaintance|Close Friend|Stranger|Confidant|Sworn Ally)/);
    expect(html).not.toMatch(/37/); expect(html).not.toMatch(/bond [+-]?\d/i);
  });
  it('an NPC with no relationship record shows no bond line; narration shows neither portrait nor bond', () => {
    const s = hero(); const ev = all('event')[0]; const npcId = Object.keys(s.npcs)[0]; delete s.relations[npcId];
    startEvent(s, ev.id, npcId); expect(render(s)).not.toContain('bond-tier');
    const s2 = hero(); s2.pending = { id: ev.id }; const html = render(s2); expect(html).not.toContain('portrait-slot'); expect(html).not.toContain('bond-tier');
  });
  it('a dungeon room uses the same frame with its floor line, choices and no old modal card', () => {
    const s = hero(); const d = all('dungeon')[0]; startDelve(s, d); advance(s);
    const html = render(s);
    expect(html).toContain('rpg-dlg'); expect(html).toContain('rpg-item'); expect(html).not.toContain('modal-back'); expect(html).toContain(`floor 1/`);
  });
  it('the delve report uses the same frame and a single Continue', () => {
    const s = hero(); const d = all('dungeon')[0];
    ds(s).report = { dungeon: d.id, outcome: 'cleared', text: 'You walk out into the light.', tone: 'good', banked: { gold: 12, bundles: 2 }, lost: { gold: 0, bundles: 0 }, firstClear: true, floorReached: 3 } as never;
    const html = render(s);
    expect(html).toContain('is behind you'); expect(html).toContain('First clear'); expect(html).toContain('Banked 12 gold and 2 finds'); expect(html).toContain('Continue'); expect(html).not.toContain('modal-back');
  });
  it('the victory prompt keeps both of its choices in the shared frame', () => {
    const html = renderToStaticMarkup(createElement(VictoryCard, { text: 'The realm is yours.', onEnd: noop, onContinue: noop }));
    expect(html).toContain('End my story here'); expect(html).toContain('Live on'); expect(html).toContain('The realm is yours.'); expect(html).toContain('rpg-dlg-accomplishment');
  });
  it('nothing is drawn when there is nothing to show', () => { expect(render(hero())).toBe(''); });
});
