/** Commissions (§8.3): NPC smiths forge for you by relationship tier; gifts to famous wielders raise your Fame (§8.2). */
import { find } from '../../core/db';
import { registerAction, registerSeasonHook, REG } from '../../core/registry';
import { log, type RunState, type NpcRuntime } from '../../core/state';
import { evalCond } from '../../core/conditions';
import { applyEffects } from '../../core/effects';
import { addMeter } from '../../core/meters';
import { addRel } from '../../core/relations';
import { relTierOf, tierIndex } from '../../core/relations';
import { rand } from '../../core/rng';
import {
  st, gradeIdx, matQty, addMat, gearById, addGear, makeGear, catalystTags, rollWith, dropTier, uniqueFromTier, removeGear,
  type CommissionKind, type GearKind,
} from './state';
import { makeLegendary } from './forge';

/** Relationship tier and NPC smith skill (NpcRuntime.skills.smith, 1..7) each kind needs. */
export const COMMISSION: Record<CommissionKind, { tier: string; skill: number; seasons: number; gold: (base?: number, tier?: number) => number }> = {
  masterwork: { tier: 'friend', skill: 2, seasons: 1, gold: base => 40 + (base ?? 0) },
  unique: { tier: 'close_friend', skill: 3, seasons: 2, gold: (_b, t) => 150 + 50 * (t ?? 1) },
  awaken: { tier: 'confidant', skill: 4, seasons: 2, gold: () => 300 },
  legendary: { tier: 'sworn_ally', skill: 5, seasons: 3, gold: () => 800 },
};
export const SABOTAGE_CHANCE = 0.2;
export const FAMOUS_ROLES = ['champion', 'hero', 'knight', 'noble', 'monarch', 'lord', 'general', 'legend', 'echo_legend'];
export const WIELDER_FAME: Record<string, number> = { masterwork: 1, unique: 2, ancient: 2, legendary: 4 };
export const WIELDER_FAME_CAP = 6;

export const smithSkill = (n?: NpcRuntime) => (n?.alive ? n.skills.smith ?? 0 : 0);
/** Relationship tier test: uses the social system's relTier condition when installed, else the core relation value. */
export function hasTier(s: RunState, npc: string, min: string): boolean {
  if (REG.conditions.has('relTier')) return evalCond(s, { relTier: { npc, min } });
  return tierIndex(relTierOf(s.relations[npc]?.value ?? 0)) >= tierIndex(min);
}
export function isFamous(s: RunState, n: NpcRuntime | undefined) {
  if (!n || !n.alive) return false;
  return !!s.flags[`famous:${n.id}`] || FAMOUS_ROLES.includes(n.role) || Object.values(n.skills).reduce((a, b) => a + b, 0) >= 15;
}

interface CommissionParams { npc: string; kind: CommissionKind; base?: string; gearKind?: GearKind; material?: string; catalysts?: string[]; uid?: string; name?: string }

function check(s: RunState, p: CommissionParams | undefined): true | string {
  const smiths = Object.values(s.npcs).filter(n => smithSkill(n) > 0 && n.location === s.location);
  if (!smiths.length) return 'hidden';
  if (!p?.npc || !p.kind) return 'Choose a smith and an order';
  const n = s.npcs[p.npc];
  if (!n || smithSkill(n) <= 0) return 'Not a smith';
  if (n.location !== s.location) return `${n.name} is not here`;
  const c = COMMISSION[p.kind];
  if (!c) return 'Unknown order';
  if (st(s).commissions.some(x => x.npc === p.npc)) return `${n.name} is still working on your last order`;
  if (smithSkill(n) < c.skill) return `${n.name} lacks the skill`;
  if (!hasTier(s, p.npc, c.tier)) return `Needs ${c.tier.replace('_', ' ')} with ${n.name}`;
  let gold = c.gold();
  if (p.kind === 'masterwork' || p.kind === 'unique') {
    const kind = p.gearKind ?? 'weapon';
    const t = kind === 'armor' ? find('armor', p.base) : find('weapon', p.base);
    if (!t || gradeIdx(t.grade) > gradeIdx('masterwork') || ('ancient' in t && t.ancient)) return 'Choose a base pattern';
    const mat = find('material', p.material);
    const need = p.kind === 'unique' ? 3 : 2;
    if (!mat) return 'Choose a material';
    if (matQty(s, mat.id) < need) return `Bring ${need} ${mat.name}`;
    if (mat.minRank > smithSkill(n)) return `${n.name} cannot work ${mat.name}`;
    const cats = p.kind === 'unique' ? p.catalysts ?? [] : [];
    if (cats.length > 2 || new Set(cats).size !== cats.length) return 'Up to 2 different catalysts';
    for (const x of cats) { const r = catalystTags(s, x); if (typeof r === 'string') return r; }
    gold = c.gold(t.value, mat.tier);
  } else {
    const g = gearById(s, p.uid);
    if (!g) return 'Choose a weapon';
    if (p.kind === 'awaken' && !g.dormant) return 'It is not dormant';
    if (p.kind === 'legendary') {
      if (!['unique', 'ancient'].includes(g.grade) || g.kind !== 'weapon') return 'Only Unique or Ancient weapons';
      if (g.dormant) return 'Awaken it first';
      if (!s.flags.great_deed) return 'No great deed has been done';
    }
  }
  return s.gold >= gold ? true : `Costs ${gold} gold`;
}

export function installCommissions() {
  registerAction<CommissionParams>({
    id: 'smith_commission', name: 'Commission a smith', category: 'smithing', slots: 1,
    desc: 'Friend: Masterwork. Close Friend: Unique (bring materials and catalysts). Confidant: awaken an Ancient. Sworn Ally: Legendary reforging.',
    available: check,
    run: (s, p, ctx) => {
      const c = COMMISSION[p.kind];
      const tags: string[] = [];
      let gold = c.gold();
      let gk: GearKind | undefined;
      if (p.kind === 'masterwork' || p.kind === 'unique') {
        gk = p.gearKind ?? 'weapon';
        const t = (gk === 'armor' ? find('armor', p.base) : find('weapon', p.base))!;
        const mat = find('material', p.material)!;
        gold = c.gold(t.value, mat.tier);
        addMat(s, mat.id, -(p.kind === 'unique' ? 3 : 2));
        for (const x of p.kind === 'unique' ? p.catalysts ?? [] : []) {
          tags.push(...(catalystTags(s, x) as string[]));
          if (find('item', x)) applyEffects(s, [{ op: 'item', id: x, qty: -1 }], ctx);
          else if (find('potion', x) && REG.effects.has('potion')) applyEffects(s, [{ op: 'potion', id: x, qty: -1 }], ctx);
        }
      }
      if (p.kind === 'legendary') delete s.flags.great_deed;
      applyEffects(s, [{ op: 'gold', amount: -gold }], ctx);
      st(s).commissions.push({
        id: `c${s.clock.turn}_${p.npc}`, npc: p.npc, kind: p.kind, base: p.base, gearKind: gk, material: p.material, tags: [...new Set(tags)],
        target: p.uid, due: s.clock.turn + c.seasons, name: p.name,
      });
      return { ok: true, msg: `${s.npcs[p.npc].name} takes the order. Expect it in ${c.seasons} season${c.seasons > 1 ? 's' : ''}.` };
    },
  });

  registerAction<{ uid: string; npc: string }>({
    id: 'smith_give_weapon', name: 'Give a weapon', category: 'smithing', slots: 1,
    desc: 'Arm someone. Your work in famous hands raises your Fame and Prestige each season.',
    available: (s, p) => {
      if (!st(s).gear.length) return 'hidden';
      if (!p?.uid || !p.npc) return 'Choose a weapon and a person';
      const n = s.npcs[p.npc];
      if (!n || !n.alive || n.location !== s.location) return 'They are not here';
      const g = gearById(s, p.uid);
      return g && g.kind === 'weapon' ? true : 'Choose a weapon';
    },
    run: (s, p) => {
      const g = removeGear(s, p.uid)!;
      g.wielder = p.npc;
      st(s).wielded.push(g);
      addRel(s, p.npc, gradeIdx(g.grade) >= gradeIdx('unique') ? 15 : 5);
      return { ok: true, msg: `${s.npcs[p.npc].name} now carries ${g.name}.` };
    },
  });

  registerSeasonHook('smithing:commissions', 565, deliverCommissions);
  registerSeasonHook('smithing:wielders', 570, s => {
    let fame = 0;
    for (const g of st(s).wielded) {
      if (g.forgedBy !== 'hero' && g.reforgedBy !== 'hero') continue;
      if (!isFamous(s, s.npcs[g.wielder ?? ''])) continue;
      fame += WIELDER_FAME[g.grade] ?? 0;
    }
    fame = Math.min(WIELDER_FAME_CAP, fame);
    if (fame <= 0) return;
    if (find('meter', 'fame')) addMeter(s, 'fame', fame);
    if (find('meter', 'prestige')) addMeter(s, 'prestige', Math.ceil(fame / 2));
  });
}

/** Deliver due commissions. A rival-tier smith (relation ≤ rival) may sabotage the work. */
export function deliverCommissions(s: RunState) {
  const S = st(s);
  const due = S.commissions.filter(c => c.due <= s.clock.turn);
  S.commissions = S.commissions.filter(c => c.due > s.clock.turn);
  for (const c of due) {
    const n = s.npcs[c.npc];
    const skill = smithSkill(n);
    const rivals = Object.values(s.npcs).filter(r => r.id !== c.npc && smithSkill(r) > 0 && tierIndex(relTierOf(s.relations[r.id]?.value ?? 0)) <= tierIndex('rival'));
    const sabotaged = rivals.length > 0 && rand(s) < SABOTAGE_CHANCE;
    const name = n?.name ?? 'The smith';
    if (!n?.alive) { log(s, `Your commission is lost: ${name} is gone.`, 'bad'); continue; }
    if (sabotaged) log(s, `Someone tampered with ${name}'s work on your order. A rival smith, surely.`, 'bad');
    const roll = (dc: number) => dropTier(rollWith(s, skill * 2, dc), sabotaged ? 2 : 0);
    if (c.kind === 'masterwork') {
      const t = roll(10);
      const g = makeGear(s, c.base!, { material: c.material, grade: 'masterwork', quality: t === 'crit' ? 'superb' : t === 'success' ? 'normal' : 'flawed', forgedBy: c.npc });
      if (g) { addGear(s, g); log(s, `${name} delivers ${g.name}.`, 'good'); }
    } else if (c.kind === 'unique') {
      const tier = find('material', c.material)?.tier ?? 1;
      const res = uniqueFromTier(s, { base: c.base!, material: c.material!, tags: c.tags, name: c.name }, roll(12 + 2 * tier + Math.min(2, c.tags.length ? 1 : 0)), c.npc, skill);
      if (res) { addGear(s, res.gear); log(s, `${name} delivers ${res.gear.name}. ${res.text}`, res.gear.quality === 'cursed' ? 'bad' : 'gold'); }
    } else if (c.kind === 'awaken') {
      const g = gearById(s, c.target);
      if (!g) { log(s, `${name} could not find the weapon to awaken.`, 'bad'); continue; }
      const t = roll(16);
      if (t === 'success' || t === 'crit') { g.dormant = false; log(s, `${name} wakes ${g.name}.`, 'gold'); }
      else log(s, `${name} could not wake ${g.name}.`, 'bad');
    } else if (c.kind === 'legendary') {
      const g = gearById(s, c.target);
      if (!g) { log(s, `${name} could not find the weapon to reforge.`, 'bad'); continue; }
      const t = roll(20);
      if (t === 'success' || t === 'crit') { makeLegendary(s, g, c.npc); log(s, `${name} reforges ${g.name} into a Legendary weapon.`, 'gold'); }
      else { s.flags.great_deed = true; log(s, `${name}'s reforging fails. The deed still lingers in the steel.`, 'bad'); }
    }
    addRel(s, c.npc, 2);
  }
}
