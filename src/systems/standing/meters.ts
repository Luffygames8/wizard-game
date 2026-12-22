/**
 * Gameplay behavior for the standing meters (§11): every meter has uses and a tension here.
 * Fame (deck keys), Honor (influence, deck keys, trials), Prestige (upkeep, scandals), Infamy (deck keys, arrests),
 * Morality (exposure, deck keys), Piety (temples, blessings, tithes, sanctuary), Influence (income, decay, spending),
 * Noble Rank (noble.ts), Social Class (lifestyle upkeep, wealth changes, prices), Reputation (prices, rival factions),
 * Guild Rank (eases class rise), Legacy (feats).
 */
import {
  all, find, addMeter, applyEffect, log, bump, newCtx, getMeter, modded, chance, resMax, householdSupports,
  registerAction, registerDeckProvider, registerMeterHook, registerModProvider, registerSeasonHook,
  type Ctx, type RunState,
} from '../../core';
import type { Modifier } from '../../data/schemas';
import { SYS, st, m, drain, socialClass, rankOrder, hasService, templesHere, regionKey } from './state';
import { heldTitleMods } from './feats';
import { decreeMods } from './noble';

// ---------------------------------------------------------------- tables
/** Lifestyle upkeep (gold/season) by Social Class: Destitute … Royal. */
export const LIFESTYLE = [0, 1, 3, 8, 20, 45, 100];
/** Gold on hand needed to rise INTO each class at season end. */
export const RISE_AT = [0, 10, 40, 150, 600, 2000, 6000];
/** Buy-price multiplier by Social Class (the poor are gouged, the rich get credit). */
export const CLASS_PRICE = [1.15, 1.05, 1, 1, 0.97, 0.95, 0.9];
/** Minimum noble rank to rise into a Social Class (Noble needs Baron, Royal needs Royal). */
export const CLASS_NEEDS_RANK = [0, 0, 0, 0, 0, 2, 5];
export const prestigeUpkeep = (s: RunState) => {
  const p = m(s, 'prestige');
  const base = p >= 1000 ? 60 : p >= 300 ? 25 : p >= 100 ? 10 : 0;
  return Math.round(modded(s, 'upkeep:prestige', base));
};
export const lifestyleUpkeep = (s: RunState) => householdSupports(s) ? 0 : Math.round(modded(s, 'upkeep:lifestyle', LIFESTYLE[socialClass(s)] ?? 0));
export const maxGuildRank = (s: RunState) => {
  const g = s.meters.guild_rank;
  return g && typeof g === 'object' ? Math.max(0, ...Object.values(g)) : 0;
};
export const riseThreshold = (s: RunState, cls: number) => Math.round((RISE_AT[cls] ?? Infinity) * (1 - 0.05 * Math.min(6, maxGuildRank(s))));

// ---------------------------------------------------------------- modifiers
export function standingMods(s: RunState): Modifier[] {
  const out: Modifier[] = [...heldTitleMods(s), ...decreeMods(s)];
  const rep = Math.max(-100, Math.min(100, m(s, 'reputation', '$region')));
  if (rep) { out.push({ target: 'price:buy', mul: 1 - rep / 500 }); out.push({ target: 'price:sell', mul: 1 + rep / 1000 }); }
  const cls = socialClass(s);
  if (CLASS_PRICE[cls] !== 1) out.push({ target: 'price:buy', mul: CLASS_PRICE[cls] });
  for (const d of all('deity')) {
    const p = getPiety(s, d.id);
    for (const b of d.blessings) if (p >= b.piety) out.push(...b.mods);
  }
  if (s.flags.tyrant) out.push({ target: 'standing:tax', mul: 2 }, { target: 'standing:influence', mul: 1.5 }, { target: 'standing:arrest', mul: 0 });
  if (rankOrder(s) >= 3) out.push({ target: 'standing:arrest', mul: 0.5 }); // the peerage is hard to touch
  return out;
}
export const getPiety = (s: RunState, deity: string) => (find('meter', 'piety') ? getMeter(s, 'piety', deity) : 0);

// ---------------------------------------------------------------- deck keys (findability, threats, class events)
export function standingDecks(s: RunState): string[] {
  const k: string[] = [];
  const fame = m(s, 'fame'), inf = m(s, 'infamy'), honor = m(s, 'honor'), mor = m(s, 'morality'), rep = m(s, 'reputation', '$region');
  if (fame >= 50) k.push('fame:known');
  if (fame >= 200) k.push('fame_high');
  if (fame >= 500) k.push('fame:hunted');
  if (fame >= 1200) k.push('fame:legend');
  if (inf >= 20) k.push('infamy:suspect', 'guards');
  if (inf >= 50) k.push('infamy:wanted', 'bounty');
  if (inf >= 80) k.push('infamy:dread');
  if (s.flags.fugitive) k.push('fugitive', 'bounty');
  if (honor >= 40) k.push('honor:honorable');
  if (honor <= -50) k.push('honor:oathbreaker');
  if (mor >= 60) k.push('morality:saintly');
  if (mor <= -60) k.push('morality:cruel');
  if (m(s, 'prestige') >= 300) k.push('prestige:eminent');
  if (rep <= -50) k.push('rep:hated');
  if (rep >= 70) k.push('rep:beloved');
  const cls = socialClass(s);
  k.push(`class:${cls}`);
  if (cls <= 1) k.push('class:low');
  if (cls >= 4) k.push('class:high');
  const rank = rankOrder(s);
  if (rank >= 1) {
    k.push('noble');
    const r = all('nobleRank').find(x => x.order === rank);
    if (r) { k.push(`noble:${r.id}`); if (r.threatDeck) k.push(r.threatDeck); }
    if (rank >= 2 && hasService(s, 'court')) k.push('court');
  }
  if (s.flags.tyrant) k.push('threat:rebellion');
  for (const d of all('deity')) if (getPiety(s, d.id) >= 25) k.push(`devotee:${d.id}`);
  return k;
}

// ---------------------------------------------------------------- meter hooks
let quietDrop = false;
function installHooks() {
  /** Scandal: any Infamy gain drops Prestige sharply (3 per point). */
  registerMeterHook('infamy', (s, prev, next) => {
    if (next <= prev || !find('meter', 'prestige')) return;
    const lost = drain(s, 'prestige', Math.round((next - prev) * 3));
    if (lost >= 5) log(s, `Scandal! Polite society turns its back (Prestige −${Math.round(lost)}).`, 'bad');
  });
  /** Helping a faction hurts its rivals (half the gain). */
  registerMeterHook('reputation', (s, prev, next, key) => {
    if (next <= prev || !key?.startsWith('faction:')) return;
    const f = find('faction', key.slice(8));
    for (const r of f?.rivals ?? []) addMeter(s, 'reputation', -(next - prev) / 2, `faction:${r}`);
  });
  /** Falling in Social Class costs Prestige. */
  registerMeterHook('social_class', (s, prev, next) => {
    if (next >= prev || !find('meter', 'prestige')) return;
    const pen = (prev - next) * (5 + 3 * prev) * (quietDrop ? 0.5 : 1);
    drain(s, 'prestige', pen);
    log(s, `You fall to ${find('meter', 'social_class')!.ladder?.[Math.round(next)] ?? 'a lower class'}. Old friends stop calling.`, 'bad');
  });
  /** Piety with one god cools your standing with rival gods (a third of the gain). */
  registerMeterHook('piety', (s, prev, next, key) => {
    if (next <= prev || !key) return;
    for (const r of find('deity', key)?.rivals ?? []) if (getPiety(s, r) > 0) addMeter(s, 'piety', -(next - prev) / 3, r);
  });
}

// ---------------------------------------------------------------- season hooks
function seasonPrestige(s: RunState) {
  const S = st(s);
  const cost = prestigeUpkeep(s);
  if (!cost || s.flags.imprisoned) return;
  if (S.galaTurn >= s.clock.turn - 1) return; // a gala last season covered it
  if (s.gold >= cost) { s.gold -= cost; S.ledger.patronage = cost; return; }
  const lost = drain(s, 'prestige', Math.max(5, Math.round(m(s, 'prestige') * 0.1)));
  S.ledger.prestigeSlipped = Math.round(lost);
  log(s, `You could not keep up your patronage; your Prestige slips (−${Math.round(lost)}).`, 'bad');
}
function seasonLifestyle(s: RunState) {
  if (!find('meter', 'social_class') || s.flags.imprisoned) return;
  if (householdSupports(s, 1)) return;   // the season that just ended was lived as a child (including the one ending on the 16th birthday): no charge, no class change: the allowance stays the child's own
  const S = st(s);
  const cls = socialClass(s);
  const cost = lifestyleUpkeep(s);
  if (s.gold >= cost) {
    s.gold -= cost; if (cost) S.ledger.lifestyle = cost;
    const next = cls + 1;
    if (next <= 6 && (S.lifestyleCap === undefined || next <= S.lifestyleCap) && rankOrder(s) >= CLASS_NEEDS_RANK[next] && s.gold >= riseThreshold(s, next)) {
      addMeter(s, 'social_class', 1);
      log(s, `Your wealth lifts you into the ${find('meter', 'social_class')!.ladder?.[next]} class. Expect higher costs, and better doors.`, 'good');
    }
  } else {
    S.ledger.lifestyle = s.gold; s.gold = 0;
    if (cls > 0) addMeter(s, 'social_class', -1);
  }
}
function seasonPiety(s: RunState) {
  if (!find('meter', 'piety') || s.flags.imprisoned) return;
  for (const d of all('deity')) {
    if (getPiety(s, d.id) < 25) continue;
    const tithe = Math.max(1, Math.min(30, Math.ceil(s.gold * 0.03)));
    if (s.gold >= tithe) { s.gold -= tithe; st(s).ledger[`tithe:${d.id}`] = tithe; }
    else { addMeter(s, 'piety', -5, d.id); log(s, `You could not pay your tithe to ${d.name}.`, 'bad'); }
  }
}
/** Morality is hidden; a mismatch with your public face can be exposed (or, for the good, vindicated). */
function seasonMorality(s: RunState) {
  if (!find('meter', 'morality') || s.flags.imprisoned) return;
  const mor = m(s, 'morality'), rep = m(s, 'reputation', '$region');
  if (mor <= -40 && rep >= 30 && m(s, 'fame') >= 50 && chance(s, 0.08)) {
    addMeter(s, 'reputation', -20, '$region');
    addMeter(s, 'infamy', 5);
    s.flags.exposed = s.clock.turn + 1;
    bump(s, 'exposures');
    log(s, 'Exposed! Witnesses come forward about what you really are.', 'bad');
  } else if (mor >= 40 && m(s, 'infamy') >= 30 && chance(s, 0.08)) {
    drain(s, 'infamy', 5);
    addMeter(s, 'reputation', 5, '$region');
    log(s, 'Vindicated: the people learn the good you did in secret.', 'good');
  }
}

// ---------------------------------------------------------------- actions
const deityParam = (s: RunState, p?: { deity?: string }) => {
  const here = templesHere(s);
  return p?.deity ? (here.includes(p.deity) ? p.deity : undefined) : here[0];
};
const scaled = (s: RunState, id: string, amount: number, c: Ctx, key?: string) => applyEffect(s, { op: 'meter', id, amount: amount * c.scale, key }, c);

function installActions() {
  // ---- Prestige
  registerAction({
    id: 'standing:host_gala', name: 'Host a gala', category: 'society', desc: 'Entertain the elite. Raises Prestige and covers this season’s patronage.', slots: 1, fatigueKey: 'gala',
    available: s => (socialClass(s) < 3 ? 'hidden' : s.gold < galaCost(s) ? `Needs ${galaCost(s)} gold` : true),
    run: (s, _p, c) => {
      applyEffect(s, { op: 'gold', amount: -galaCost(s) }, c);
      scaled(s, 'prestige', 8 + 2 * socialClass(s), c);
      scaled(s, 'influence', 2, c);
      st(s).galaTurn = s.clock.turn;
      return { ok: true, msg: 'The candles burn late.' };
    },
  });
  // ---- Influence spending
  registerAction({
    id: 'standing:pardon', name: 'Buy a pardon', category: 'influence', desc: 'Spend Influence to have charges quietly dropped (lowers Infamy, clears fugitive status).', slots: 1, fatigueKey: 'pardon',
    available: s => (m(s, 'infamy') <= 0 && !s.flags.fugitive ? 'hidden' : rankOrder(s) < 1 && !hasService(s, 'court') ? 'Needs a noble title or a court' : m(s, 'influence') < pardonCost(s) ? `Needs ${pardonCost(s)} Influence` : true),
    run: (s, _p, c) => {
      drain(s, 'influence', pardonCost(s));
      const cut = drain(s, 'infamy', Math.round(20 * c.scale));
      delete s.flags.fugitive;
      c.notes.push(`Infamy −${Math.round(cut)}`);
      return { ok: true, msg: 'The records are amended.' };
    },
  });
  registerAction<{ kind: 'gold' | 'prestige' | 'reputation' | 'license' | 'block_rival'; license?: string }>({
    id: 'standing:favor', name: 'Call in a favor', category: 'influence', desc: 'Turn Influence into gold, Prestige, local goodwill, a license, or a blocked rival.', slots: 1,
    fatigueKey: (_s, p) => `favor:${p?.kind ?? '?'}`,
    available: (s, p) => {
      if (m(s, 'influence') < 10) return 'hidden';
      if (!p?.kind || !(p.kind in FAVOR_COST)) return 'Choose a favor';
      if (p.kind === 'license' && (!p.license || s.flags[`license:${p.license}`])) return p.license ? 'Already licensed' : 'Name the license';
      return m(s, 'influence') >= FAVOR_COST[p.kind] ? true : `Needs ${FAVOR_COST[p.kind]} Influence`;
    },
    run: (s, p, c) => {
      drain(s, 'influence', FAVOR_COST[p.kind]);
      if (p.kind === 'gold') applyEffect(s, { op: 'gold', amount: 40, scale: true }, c);
      else if (p.kind === 'prestige') scaled(s, 'prestige', 8, c);
      else if (p.kind === 'reputation') scaled(s, 'reputation', 8, c, '$region');
      else if (p.kind === 'license') { s.flags[`license:${p.license}`] = true; c.notes.push(`License: ${p.license}`); }
      else { s.flags.rival_blocked = s.clock.turn + 4; c.notes.push('Your rival is blocked for a year'); }
      bump(s, 'favors');
      return { ok: true };
    },
  });
  // ---- Infamy
  registerAction({
    id: 'standing:lie_low', name: 'Lie low', category: 'self', desc: 'A quiet season out of sight: Infamy fades, but so does Fame.', slots: 4, fatigueKey: 'lie_low',
    available: s => (m(s, 'infamy') <= 0 && !s.flags.fugitive ? 'hidden' : true),
    run: (s, _p, c) => {
      drain(s, 'infamy', Math.round(12 * c.scale));
      drain(s, 'fame', 5);
      if (c.scale >= 0.5 && s.flags.fugitive) delete s.flags.fugitive;
      return { ok: true, msg: 'Out of sight, out of mind.' };
    },
  });
  // ---- Social Class
  registerAction<{ dir: 'down' | 'up' }>({
    id: 'standing:lifestyle', name: 'Change lifestyle', category: 'self', desc: 'Live modestly (drop a class: lower upkeep, half the Prestige loss) or allow your wealth to lift you again.', slots: 0,
    available: (s, p) => (p?.dir === 'down' ? (socialClass(s) <= 0 ? 'Cannot live more modestly' : true) : p?.dir === 'up' ? (st(s).lifestyleCap === undefined ? 'Already living as your wealth allows' : true) : 'Choose up or down'),
    run: (s, p) => {
      const S = st(s);
      if (p.dir === 'down') { quietDrop = true; try { addMeter(s, 'social_class', -1); } finally { quietDrop = false; } S.lifestyleCap = socialClass(s); }
      else S.lifestyleCap = undefined;
      return { ok: true };
    },
  });
  // ---- Piety
  registerAction<{ deity?: string }>({
    id: 'standing:offering', name: 'Make an offering', category: 'temple', desc: 'Gold at the altar for a god’s favor (rival gods notice).', slots: 1,
    fatigueKey: (s, p) => `offering:${deityParam(s, p) ?? '?'}`,
    available: (s, p) => (!templesHere(s).length ? 'hidden' : !deityParam(s, p) ? 'No temple of that god here' : s.gold < 10 ? 'Needs 10 gold' : true),
    run: (s, p, c) => {
      const d = deityParam(s, p)!;
      applyEffect(s, { op: 'gold', amount: -10 }, c);
      scaled(s, 'piety', 8, c, d);
      return { ok: true };
    },
  });
  registerAction<{ deity?: string }>({
    id: 'standing:temple_service', name: 'Serve the temple', category: 'temple', desc: 'A season of service: Piety, peace of mind and a little goodness.', slots: 4,
    fatigueKey: (s, p) => `service:${deityParam(s, p) ?? '?'}`,
    available: (s, p) => (!templesHere(s).length ? 'hidden' : !deityParam(s, p) ? 'No temple of that god here' : true),
    run: (s, p, c) => {
      const d = deityParam(s, p)!;
      scaled(s, 'piety', 14, c, d);
      applyEffect(s, { op: 'res', id: 'sanity', amount: 8, scale: true }, c);
      scaled(s, 'morality', 2, c);
      return { ok: true };
    },
  });
  registerAction<{ deity?: string }>({
    id: 'standing:temple_healing', name: 'Seek healing', category: 'temple', desc: 'The faithful are healed (Piety 25+ with this temple’s god; spends a little favor).', slots: 1, fatigueKey: 'temple_healing',
    available: (s, p) => { const d = deityParam(s, p); return !templesHere(s).length ? 'hidden' : !d || getPiety(s, d) < 25 ? 'Only for the faithful (Piety 25)' : true; },
    run: (s, p, c) => {
      const d = deityParam(s, p)!;
      applyEffect(s, { op: 'res', id: 'health', amount: Math.round(resMax(s, 'health') * 0.5 * c.scale) }, c);
      drain(s, 'piety', 3, d);
      return { ok: true };
    },
  });
}
export const galaCost = (s: RunState) => 20 + 10 * socialClass(s);
export const pardonCost = (s: RunState) => 10 + Math.floor(m(s, 'infamy') / 5);
export const FAVOR_COST: Record<string, number> = { gold: 10, prestige: 10, reputation: 10, license: 25, block_rival: 20 };

export function installMeters() {
  installHooks();
  installActions();
  registerModProvider(SYS, standingMods);
  registerDeckProvider(standingDecks);
  registerSeasonHook('standing:prestige', 530, seasonPrestige);
  registerSeasonHook('standing:lifestyle', 540, seasonLifestyle);
  registerSeasonHook('standing:piety', 550, seasonPiety);
  registerSeasonHook('standing:morality', 560, seasonMorality);
}
export { regionKey, newCtx };
