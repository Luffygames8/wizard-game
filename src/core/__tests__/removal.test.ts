/**
 * The v12 removal pass: the Calamity, the doom clock, story pace and stagnation are gone; the four counter chains live on as
 * independent legendary storylines that every life can find. These tests are the checks for that promise.
 */
import { it, expect, describe } from 'vitest';
import { boot } from '../boot';
import { all, find } from '../db';
import { newRun } from '../run';
import { newCtx } from '../effects';
import { evalCond } from '../conditions';
import { deserialize, serialize, SAVE_VERSION, LEGEND_CHAINS } from '../save';
import { doAction } from '../actions';
import { REG } from '../registry';
import { startEvent, choose } from '../events';
import { PERSONAL_FLAGS } from '../../systems/succession';
import { LEGENDS } from '../../data/legends/kit';
import { hasFeat } from '../../systems/standing/feats';
import { metaFor } from '../../sim/sim';

boot();
const RAW = import.meta.glob('./saves/v11_*.json', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const raw = (name: string) => RAW[`./saves/v11_${name}.json`];
const text = JSON.stringify([...all('event'), ...all('eventChain'), ...all('feat'), ...all('achievement'), ...all('weapon'), ...all('decree'), ...all('artifact')]);

describe('nothing of the Calamity or stagnation is left in the content', () => {
  it('has no doom effects, doom modifiers, stagnation effects or calamity conditions', () => {
    for (const bad of ['"op":"doom"', '"doom:rate"', '"stagnation"', '"calamity":"', '"calamityStage"', '"doomPerSeason"']) expect(text.includes(bad), bad).toBe(false);
  });
  it('registers no calamity content type, condition, effect or loss check, and starts no life with calamity state', () => {
    expect(all('calamity' as never)).toEqual([]);
    for (const c of ['calamity', 'doom', 'calamityStage']) expect(REG.conditions.has(c), c).toBe(false);
    expect(REG.effects.has('doom')).toBe(false);
    expect(REG.lossChecks.map(l => l.id).sort()).toEqual(['corruption', 'death', 'debt', 'madness', 'poison']);
    const s = newRun({ mode: 'custom', seed: 5, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all'));
    expect('calamity' in s).toBe(false); expect(s.res.stagnation).toBeUndefined(); expect(s.version).toBe(SAVE_VERSION);
  });
});

describe('the four legends are independent storylines available to every life', () => {
  it('the steps in the content helper match the real chains, and LEGEND_CHAINS matches both', () => {
    for (const l of Object.values(LEGENDS)) {
      const chain = find('eventChain', l.chain)!;
      expect(chain, l.chain).toBeTruthy();
      expect(chain.steps.map(s => s.id)).toEqual([...l.steps]);
    }
    expect([...LEGEND_CHAINS].sort()).toEqual(Object.values(LEGENDS).map(l => l.chain).sort());
  });
  it('every legend can be taken up in a fresh life (some event with no progress requirement starts its chain)', () => {
    const s = newRun({ mode: 'custom', seed: 9, class: 'swordsman', race: 'human', startAge: 16 }, metaFor('all'));
    for (const l of Object.values(LEGENDS)) {
      const starters = all('event').filter(e => e.choices.some(c => JSON.stringify(c).includes(`"op":"chain","id":"${l.chain}","to":"start"`)));
      expect(starters.length, `${l.chain} has a starting event`).toBeGreaterThan(0);
      expect(starters.some(e => evalCond(s, e.cond, newCtx())), `${l.chain}: a starting event is eligible at the start of a life`).toBe(true);
    }
  });
  it('every step of every legend has an event that can fire when the player reaches it', () => {
    const events = all('event');
    for (const l of Object.values(LEGENDS)) {
      l.steps.forEach((step, i) => {
        if (i === 0) return; // step 1 queues its own briefing event
        const has = events.some(e => e.kind === 'chain' && JSON.stringify(e.cond ?? {}).includes(`"chain":{"id":"${l.chain}","step":"${step}"}`) && !/"any"/.test(JSON.stringify(e.cond)));
        expect(has, `${l.chain}:${step}`).toBe(true);
      });
    }
  });
  it('no legend event is gated on age or year (nothing can be missed by being late)', () => {
    for (const e of all('event')) {
      const c = JSON.stringify(e.cond ?? {});
      if (!LEGEND_CHAINS.some(id => JSON.stringify(e).includes(`"${id}"`))) continue;
      expect(/"(age|year|ageStage)"/.test(c), `${e.id}`).toBe(false);
    }
  });
  it('a completed legend is an accomplishment, not a victory: the chain rewards a legendary feat and nothing offers a win path', () => {
    for (const [id, feat] of [['chain_lich', 'legend_hollow_king'], ['chain_void', 'legend_void_rift'], ['chain_dragon', 'legend_ember_tyrant'], ['chain_plague', 'legend_the_hush']]) {
      expect(find('eventChain', id)!.reward?.some(r => r.op === 'feat' && (r as { id: string }).id === feat), id).toBe(true);
      expect(find('feat', feat)?.tier).toBe('legendary');
    }
    const finals = JSON.stringify(all('event').filter(e => JSON.stringify(e).includes('legend_completed')));
    expect(finals.includes('"path":"stop_calamity"')).toBe(false);
    expect(finals.includes('calamity_epilogue')).toBe(false); // the epilogue is only for saves that already queued it
  });
});

describe('save migration v11 -> v12 on the real v11 fixtures', () => {
  const names = Object.keys(RAW).map(k => k.slice('./saves/v11_'.length, -'.json'.length));
  it('has fixtures to migrate', () => { expect(names.length).toBeGreaterThanOrEqual(15); });
  for (const n of names) {
    it(`${n}: the clock, stagnation and the calamity flags are gone; chains, victories and records are untouched`, () => {
      const o = JSON.parse(raw(n)).run; const s = deserialize(raw(n));
      expect(s.version).toBe(12);
      expect('calamity' in s).toBe(false); expect(s.res.stagnation).toBeUndefined(); expect(s.stats._lastVariety).toBeUndefined();
      for (const k of ['doom_max', 'calamity_trigger_age', 'calamity_foreshadowed']) expect(s.flags[k], k).toBeUndefined();
      expect(s.chains).toEqual(o.chains);
      expect(s.victory).toEqual(o.victory);
      expect(s.result?.cause).toBe(o.result?.cause); // an old 'calamity' ending is still readable
      for (const r of Object.values(s.relations)) expect(r.tags).not.toContain('calamity_pact');
    });
  }
  it('each of the four calamity chains is still in progress at the same step after migration', () => {
    for (const [fx, chain] of [['chain_lich_mid', 'chain_lich'], ['chain_void_mid', 'chain_void'], ['chain_dragon_mid', 'chain_dragon'], ['chain_plague_mid', 'chain_plague']]) {
      const o = JSON.parse(raw(fx)).run; const s = deserialize(raw(fx));
      expect(s.chains[chain]).toBe(o.chains[chain]); expect(s.chains[chain]).not.toBe('done');
    }
  });
  it('every step of every legend, on a migrated save, has an event that is eligible (no calamity condition stands in the way)', () => {
    for (const l of Object.values(LEGENDS)) {
      l.steps.forEach((step, i) => {
        if (i === 0) return; // step 1 is the briefing queued when the chain starts
        const f = JSON.parse(raw('victory_prompt_open')); f.run.chains = { [l.chain]: step };
        const s = deserialize(JSON.stringify(f));
        // the step's own event: a chain event whose condition REQUIRES this step (hint events only mention steps inside an `any`)
        const ev = all('event').filter(e => e.kind === 'chain' && (e.cond as { chain?: { id: string; step: string } } | undefined)?.chain?.id === l.chain && (e.cond as { chain: { step: string } }).chain.step === step);
        expect(ev.length, `${l.chain}:${step} has an event`).toBeGreaterThan(0);
        expect(ev.some(e => evalCond(s, e.cond, newCtx())), `${l.chain}:${step} is eligible`).toBe(true);
      });
    }
  });
  it('an epilogue that was already queued in a v11 save still pays out the old victory (in-flight saves lose nothing)', () => {
    const s = deserialize(raw('chain_lich_mid'));
    s.pending = undefined; s.queue = [];
    startEvent(s, 'calamity_epilogue');
    expect((s.pending as { id: string } | undefined)?.id).toBe('calamity_epilogue');
    choose(s, 0);
    expect(s.victory?.path).toBe('stop_calamity');
  });
  it('legend feats are earned by the life that did the deed: their trigger flags are personal, so a successor does not earn them again', () => {
    for (const feat of ['legend_hollow_king', 'legend_void_rift', 'legend_ember_tyrant', 'legend_the_hush']) {
      const trig = JSON.stringify(find('feat', feat)!.trigger);
      const flag = /"flag":"([^"]+)"/.exec(trig)?.[1];
      expect(flag, feat).toBeTruthy(); expect(PERSONAL_FLAGS, feat).toContain(flag!);
    }
    expect(PERSONAL_FLAGS).toContain('legend_completed');
  });
  it('an ended calamity (old flag) and a finished chain both migrate to a completed legend, and the legendary feat is granted', () => {
    const f = JSON.parse(raw('chain_lich_mid')); f.run.chains.chain_lich = 'done'; f.run.flags.calamity_averted = true;
    const s = deserialize(JSON.stringify(f));
    expect(s.flags.legend_completed).toBe(true); expect(s.flags['legend_done:chain_lich']).toBe(true);
    s.pending = undefined; s.queue = [];
    for (let i = 0; i < 3; i++) doAction(s, 'end_season');
    expect(hasFeat(s, 'legend_hollow_king')).toBe(true);
  });
  it('a life saved with a nemesis pact loses the pact tag and its doom counter', () => {
    const f = JSON.parse(raw('guild_adult_swordsman'));
    f.run.relations.someone = { value: -90, loyalty: 0, lastTurn: 0, tags: ['calamity_pact', 'x'] };
    f.run.sys.social = { ...(f.run.sys.social ?? {}), pactDoom: 7 };
    const s = deserialize(JSON.stringify(f));
    expect(s.relations.someone.tags).toEqual(['x']);
    expect((s.sys.social as { pactDoom?: number }).pactDoom).toBeUndefined();
  });
  it('a migrated save re-saves at v12 and loads again', () => {
    const s = deserialize(raw('chain_dragon_mid'));
    expect(JSON.parse(serialize(s)).version).toBe(12);
    expect(deserialize(serialize(s)).chains).toEqual(s.chains);
  });
});
