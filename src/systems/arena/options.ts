/** Parameter choices for arena actions (UI pickers, bots). Behaviour lives in index.ts / betting.ts / fighting.ts. */
import { registerActionOptions, type ActionOption } from '../../core/registry';
import type { RunState } from '../../core/state';
import { cardView, getCard } from './card';
import { bribeCost, type BetParams, type FixParams } from './betting';
import type { FightParams } from './fighting';
import { ast, betLimit, FIGHT_TYPES, SHARK_LIMIT_MULT } from './state';

const FIGHT_NAMES: Record<string, string> = { duel: 'Duel', team: 'Team fight', pit: 'Beast pit', death: 'Death match', exhibition: 'Exhibition', champion: 'Title bout' };
const stakes = (s: RunState) => [...new Set([10, Math.floor(betLimit(s) / 2), betLimit(s)])].filter(x => x >= 1 && x <= Math.max(1, s.gold)).sort((a, b) => a - b);
const odds = (o: number) => `pays ${o.toFixed(2)}x`;

export function installOptions() {
  registerActionOptions<BetParams>('arena_bet', s => {
    const cv = cardView(s); if (!cv) return [];
    const out: ActionOption<BetParams>[] = [];
    for (const b of cv.bouts) {
      const group = `Bout ${b.i + 1}: ${b.name}`;
      const lines: { kind: BetParams['kind']; pick: string; label: string; hint: string }[] = [
        { kind: 'winner', pick: 'a', label: `${b.a.name} wins`, hint: `${odds(b.a.odds)} · chance ${b.a.text}` },
        { kind: 'winner', pick: 'b', label: `${b.b.name} wins`, hint: `${odds(b.b.odds)} · chance ${b.b.text}` },
        ...b.methods.map(m => ({ kind: 'method' as const, pick: m.method, label: `Ends by ${m.method}`, hint: odds(m.odds) })),
      ];
      for (const l of lines) for (const stake of stakes(s)) out.push({ label: `${l.label}, stake ${stake}`, params: { bout: b.i, kind: l.kind, pick: l.pick, stake }, hint: l.hint, group });
    }
    return out;
  });
  registerActionOptions('arena_scout', s => {
    const cv = cardView(s); if (!cv) return [];
    return cv.bouts.flatMap(b => (['a', 'b'] as const).map(side => ({ label: `Scout ${b[side].name}`, params: { bout: b.i, side }, hint: `${b.name} · now: ${b[side].text}`, group: `Bout ${b.i + 1}` })));
  });
  registerActionOptions<FixParams>('arena_fix', s => {
    const card = getCard(s); const cv = cardView(s); if (!card || !cv) return [];
    return cv.bouts.filter(b => !b.fixed).flatMap(b => (['a', 'b'] as const).flatMap(side => (['bribe', 'poison'] as const).map(method => ({
      label: `${method === 'bribe' ? 'Bribe' : 'Poison'} ${b[side].name}`, params: { bout: b.i, side, method },
      hint: method === 'bribe' ? `${bribeCost(card, b.i)} gold` : 'Needs a poison', group: `Bout ${b.i + 1}: ${b.name}`,
    }))));
  });
  registerActionOptions('arena_loan', s => {
    const room = betLimit(s) * SHARK_LIMIT_MULT - ast(s).sharkLent;
    return [...new Set([Math.min(room, 20), Math.floor(room / 2), room])].filter(x => x >= 1).map(amount => ({ label: `Borrow ${amount} gold`, params: { amount }, hint: `Owe ${Math.ceil(amount * 1.3)}` }));
  });
  registerActionOptions<FightParams>('arena_fight', () => FIGHT_TYPES.flatMap(type => {
    const o: ActionOption<FightParams>[] = [
      { label: `${FIGHT_NAMES[type]} (efficient)`, params: { type, style: 'efficient' }, group: FIGHT_NAMES[type] },
      { label: `${FIGHT_NAMES[type]} (showy)`, params: { type, style: 'showy' }, hint: 'Fame even in defeat; riskier', group: FIGHT_NAMES[type] },
    ];
    if (type !== 'exhibition' && type !== 'death') o.push({ label: `${FIGHT_NAMES[type]} (throw the fight)`, params: { type, throw: true }, hint: 'Lose on purpose', group: FIGHT_NAMES[type] });
    return o;
  }));
  registerActionOptions('arena_spare', () => [{ label: 'Spare them', params: { spare: true } }, { label: 'Finish them', params: { spare: false } }]);
  registerActionOptions<{ style?: 'showy' | 'efficient' }>('arena_tournament', () => [{ label: 'Fight efficiently', params: { style: 'efficient' as const } }, { label: 'Fight showily', params: { style: 'showy' as const } }]);
}
