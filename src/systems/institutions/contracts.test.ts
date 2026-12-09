import { it, expect, beforeEach } from 'vitest';
import { doAction, getMeter, spendTime, applyEffects, registerOddsRevealer, get } from '../../core';
import { world, hero, calls } from './testkit';
import { st } from './state';
import { board, contractView, payFor, validateAssignments } from './contracts';
import { mainGuild } from './guilds';

beforeEach(world);
const mage = () => { const s = hero(); s.flags.school_earth = 3; s.flags.school_fire = 1; s.flags.school_void = 5; return s; };

it('lists ALL qualifying options, and an OLDER school can be assigned (v1 "latest school" bug)', () => {
  const s = mage();
  expect(board(s)).toContain('mine');
  const v = contractView(s, 'study');
  expect(v.requirements[0].options.map(o => o.id).sort()).toEqual(['school:earth', 'school:fire', 'school:void']);
  const r = doAction(s, 'contract_take', { contract: 'study', assignments: { magic: 'school:earth' } });
  expect(r.ok).toBe(true);
  expect(calls.filter(c => c.op === 'schoolXp').map(c => c.e.school)).toEqual(['earth']);
  expect(calls[0].e.source).toBe('contract');
});

it('any system substitutes: Martial Level fills an Earth requirement and earns martial XP', () => {
  const s = hero(); s.flags.martial_level = 5; s.inventory.push({ id: 'lens', qty: 1 });
  expect(validateAssignments(s, get('contract', 'mine'), { dig: 'school:earth' })).toMatch(/does not qualify/);
  expect(validateAssignments(s, get('contract', 'mine'), {})).toMatch(/Assign/);
  expect(validateAssignments(s, get('contract', 'mine'), { dig: 'martial', light: 'martial' })).toMatch(/does not qualify|two/);
  expect(doAction(s, 'contract_take', { contract: 'mine', assignments: { dig: 'martial', light: 'item:lens' } }).ok).toBe(true);
  expect(calls.map(c => c.op)).toEqual(['martialXp']);
});

it('heroes with nothing qualifying cannot take it', () => {
  const s = hero();
  expect(doAction(s, 'contract_take', { contract: 'mine', assignments: {} }).msg).toMatch(/nothing/);
});

it('anti-grind: repeating a contract type pays and teaches less; history fades', () => {
  const s = mage(); s.hero.attrs.intellect = 30;
  const pays: number[] = [], xps: number[] = [];
  for (let i = 0; i < 5; i++) {
    s.res.stamina.cur = 30; st(s).doneThisSeason = []; s.clock.slot = 0;
    const g = s.gold; calls.length = 0;
    doAction(s, 'contract_take', { contract: 'study', assignments: { magic: 'school:void' } });
    pays.push(s.gold - g); xps.push(calls[0]?.e.amount ?? 0);
  }
  expect(pays[1]).toBeLessThan(pays[0]);
  expect(pays[4]).toBeLessThan(pays[0] * 0.1);
  expect(xps[4]).toBeLessThan(xps[0] * 0.1);
  spendTime(s, 16);
  expect(st(s).history.research).toBeUndefined();
});

it('board: done contracts leave for the season; boards refresh each season', () => {
  const s = mage();
  doAction(s, 'contract_take', { contract: 'study', assignments: { magic: 'school:fire' } });
  expect(board(s)).not.toContain('study');
  const turn = st(s).boards.town.turn;
  spendTime(s, 4);
  expect(board(s)).toContain('study');
  expect(st(s).boards.town.turn).toBe(turn + 1);
});

it('pay scales with region wealth and reputation; dropouts earn less', () => {
  const s = mage(); const c = get('contract', 'study');
  const base = payFor(s, c);
  s.location = 'gold_city';
  expect(payFor(s, c)).toBeGreaterThan(base);
  s.location = 'town'; s.meters.reputation = { vale: 100 };
  expect(payFor(s, c)).toBeGreaterThan(base);
  s.meters.reputation = { vale: 0 }; s.flags.dropout = true;
  expect(payFor(s, c)).toBeLessThan(base);
});

it('odds show as words unless a revealer grants exact', () => {
  const s = mage();
  expect(['certain', 'likely', 'even', 'risky', 'long shot']).toContain(contractView(s, 'study').odds.text);
  registerOddsRevealer((_s, ch) => (ch.label?.startsWith('contract:') ? 'exact' : null));
  expect(contractView(s, 'study').odds.text).toMatch(/%$/);
});

it('illegal contracts raise Infamy; guild contracts need membership and advance promotion', () => {
  const s = mage();
  doAction(s, 'contract_take', { contract: 'smuggle' });
  expect(getMeter(s, 'infamy')).toBeGreaterThan(0);
  expect(board(s)).not.toContain('mage_job');
  applyEffects(s, [{ op: 'joinGuild', guild: 'mages' }]);
  expect(board(s)).toContain('mage_job');
  s.hero.attrs.willpower = 30;
  doAction(s, 'contract_take', { contract: 'mage_job' });
  expect(mainGuild(s)!.contracts).toBe(1);
  expect(mainGuild(s)!.progress).toBeGreaterThan(0);
});

it('accept then abandon: Honor loss, abandon effects, guild penalty; missed deadline auto-abandons', () => {
  const s = mage();
  applyEffects(s, [{ op: 'joinGuild', guild: 'mages' }]);
  doAction(s, 'contract_accept', { contract: 'mage_job' });
  expect(st(s).active?.id).toBe('mage_job');
  doAction(s, 'contract_abandon');
  expect(getMeter(s, 'honor')).toBe(-5);
  expect(mainGuild(s)!.progress).toBe(-15);
  doAction(s, 'contract_accept', { contract: 'mine', assignments: { dig: 'school:earth' } });
  spendTime(s, 8);
  expect(st(s).active).toBeUndefined();
  expect(getMeter(s, 'honor')).toBe(-10);
  expect(getMeter(s, 'reputation', 'vale')).toBe(-4);
});

it('offerContract adds a contract anywhere; contract_work resolves an accepted one', () => {
  const s = mage(); s.location = 'woods';
  expect(board(s)).not.toContain('mine');
  applyEffects(s, [{ op: 'offerContract', contract: 'mine' }]);
  expect(board(s)).toContain('mine');
  doAction(s, 'contract_accept', { contract: 'mine', assignments: { dig: 'school:earth' } });
  expect(doAction(s, 'contract_work')).toMatchObject({ ok: true });
  expect(st(s).active).toBeUndefined();
  expect(s.stats.contracts).toBe(1);
});

it('is deterministic for a seed', () => {
  const play = () => { world(); const s = mage(); for (let i = 0; i < 6; i++) { s.res.stamina.cur = 30; doAction(s, 'contract_take', { contract: i % 2 ? 'study' : 'smuggle', assignments: i % 2 ? { magic: 'school:earth' } : {} }); spendTime(s, 4); } return JSON.stringify([s.gold, s.meters, s.rng]); };
  expect(play()).toBe(play());
});
