import { it, expect, beforeEach } from 'vitest';
import { doAction, evalCond, getMeter, setMeter, spendTime, applyEffects, activeDecks, modTotals, choose, closeEvent } from '../../core';
import { world, hero, calls } from './testkit';
import { st } from './state';
import { mainGuild, promotionNeeds } from './guilds';

beforeEach(world);

it('joining needs the hall and the entry fee; sets rank 1; hostile guilds dislike you; one main guild', () => {
  const s = hero();
  s.location = 'woods';
  expect(doAction(s, 'guild_join', { guild: 'mages' }).ok).toBe(false);
  s.location = 'town';
  expect(doAction(s, 'guild_join', { guild: 'mages' }).ok).toBe(true);
  expect(s.gold).toBe(990);
  expect(getMeter(s, 'guild_rank', 'mages')).toBe(1);
  expect(getMeter(s, 'reputation', 'guild:blades')).toBe(-15);
  expect(evalCond(s, { guild: { id: 'mages' } })).toBe(true);
  expect(evalCond(s, { guild: { rank: 2 } })).toBe(false);
  expect(doAction(s, 'guild_join', { guild: 'blades' }).msg).toMatch(/Leave/);
  applyEffects(s, [{ op: 'joinGuild', guild: 'blades' }]); // op replaces the main guild
  expect(getMeter(s, 'guild_rank', 'mages')).toBe(0);
  expect(mainGuild(s)!.id).toBe('blades');
});

it('joinCond and dropout entry penalty', () => {
  const s = hero(); s.hero.attrs.might = 1;
  expect(doAction(s, 'guild_join', { guild: 'blades' }).msg).toMatch(/will not/);
  const d = hero(); d.flags.dropout = true;
  doAction(d, 'guild_join', { guild: 'mages' });
  expect(d.gold).toBe(985);
  expect(mainGuild(d)!.progress).toBe(-20);
});

it('dues are paid each season; three unpaid seasons mean expulsion', () => {
  const s = hero();
  applyEffects(s, [{ op: 'joinGuild', guild: 'mages' }]);
  spendTime(s, 4);
  expect(s.gold).toBe(995);
  s.gold = 0;
  spendTime(s, 8);
  expect(mainGuild(s)!.unpaid).toBe(2);
  spendTime(s, 4);
  expect(mainGuild(s)).toBeUndefined();
  expect(getMeter(s, 'guild_rank', 'mages')).toBe(0);
  s.gold = 1000;
  expect(doAction(s, 'guild_join', { guild: 'mages' }).msg).toMatch(/expelled/);
});

it('promotion needs standing + guild contracts, then a built-in trial; rank mods apply', () => {
  const s = hero(); s.hero.attrs.might = 30;
  applyEffects(s, [{ op: 'joinGuild', guild: 'mages' }]);
  expect(modTotals(s, 'xp:arcane', true).mul).toBeCloseTo(1.1);
  expect(promotionNeeds(s)!.ok).toBe(false);
  applyEffects(s, [{ op: 'guildRep', amount: 30 }]);
  expect(promotionNeeds(s)!.why).toMatch(/contracts/);
  mainGuild(s)!.contracts = 1;
  expect(doAction(s, 'guild_promotion').ok).toBe(true);
  expect(getMeter(s, 'guild_rank', 'mages')).toBe(2);
  expect(mainGuild(s)!.progress).toBe(0);
});

it('promotion trial event: success flag promotes, failure flag sets back', () => {
  const s = hero(); s.hero.attrs.might = 10;
  applyEffects(s, [{ op: 'joinGuild', guild: 'blades' }, { op: 'guildRep', amount: 40 }]);
  mainGuild(s)!.contracts = 1;
  doAction(s, 'guild_promotion');
  expect(s.pending?.id).toBe('blade_trial');
  choose(s, 1); closeEvent(s);
  expect(getMeter(s, 'guild_rank', 'blades')).toBe(1);
  expect(mainGuild(s)!.progress).toBe(30);
  expect(doAction(s, 'guild_promotion').msg).toMatch(/Recently failed/);
  spendTime(s, 8); mainGuild(s)!.progress = 40;
  doAction(s, 'guild_promotion'); choose(s, 0); closeEvent(s);
  expect(getMeter(s, 'guild_rank', 'blades')).toBe(2);
});

it('services: trainer calls the owning XP op, rank-gated trainers, shop discount', () => {
  const s = hero();
  applyEffects(s, [{ op: 'joinGuild', guild: 'mages' }]);
  expect(doAction(s, 'guild_train', { service: 'trainer:school:fire' }).ok).toBe(true);
  expect(calls.find(c => c.op === 'schoolXp')!.e).toMatchObject({ school: 'fire', source: 'trainer', amount: 20 });
  expect(doAction(s, 'guild_train', { service: 'trainer:martial@3' }).msg).toMatch(/rank 3/);
  const g0 = s.gold;
  expect(doAction(s, 'guild_buy', { service: 'shop:lens' }).ok).toBe(true);
  expect(s.inventory.find(i => i.id === 'lens')?.qty).toBe(1);
  expect(g0 - s.gold).toBe(19);
});

it('rank 6: lead by election (Influence) or seize by force (Infamy, Honor); leaders earn Influence and pay no dues', () => {
  const s = hero(); s.hero.attrs.charisma = 30; s.hero.attrs.might = 30;
  applyEffects(s, [{ op: 'joinGuild', guild: 'mages' }]);
  expect(doAction(s, 'guild_lead').ok).toBe(false);
  setMeter(s, 'guild_rank', 6, 'mages'); s.meters.influence = 20;
  expect(doAction(s, 'guild_lead').ok).toBe(true);
  expect(mainGuild(s)!.leader).toBe(true);
  expect(activeDecks(s).has('guild:mages:leader')).toBe(true);
  const g = s.gold, inf = getMeter(s, 'influence');
  spendTime(s, 4);
  expect(s.gold).toBe(g);
  expect(getMeter(s, 'influence')).toBeGreaterThan(inf);
  const t = hero(); t.hero.attrs.might = 30;
  applyEffects(t, [{ op: 'joinGuild', guild: 'mages' }]);
  setMeter(t, 'guild_rank', 6, 'mages');
  doAction(t, 'guild_seize');
  expect(getMeter(t, 'honor')).toBe(-20);
  expect(getMeter(t, 'infamy')).toBeGreaterThan(0);
});

it('content setting guild_rank to 0 ends membership; guild deck keys while a member; wars come from hostile guilds', () => {
  const s = hero();
  applyEffects(s, [{ op: 'joinGuild', guild: 'mages' }]);
  expect(activeDecks(s).has('guild:mages')).toBe(true);
  let war = false;
  for (let i = 0; i < 200 && !war; i++) { s.gold = 1000; spendTime(s, 4); war = !!st(s).war; }
  expect(war).toBe(true);
  expect(s.flags['guild_war:mages']).toBe('blades');
  applyEffects(s, [{ op: 'meter', id: 'guild_rank', key: 'mages', amount: -6 }]);
  expect(mainGuild(s)).toBeUndefined();
});
