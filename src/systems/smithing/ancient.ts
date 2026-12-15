/** Ancient weapons (§8.4): dormant until awakened; sentient ones judge you; calamity-tied ones move the doom clock. */
import { find } from '../../core/db';
import { registerAction, registerSeasonHook, registerMeterHook } from '../../core/registry';
import { log, bump, type RunState } from '../../core/state';
import { evalCond } from '../../core/conditions';
import { applyEffects } from '../../core/effects';
import { getMeter } from '../../core/meters';
import { rollCheck } from '../../core/checks';
import { st, gearById, equippedWeapon, removeGear, smithRank, hasHeat, spendHeat, forgeCheck, type GearInst } from './state';
import { forgeReady } from './forge';

export const LOYALTY_TOLERANCE = 30;
export const CORRUPT_EQUIPPED = 8;
export const CORRUPT_OWNED = 3;

const sentientOf = (g: GearInst | undefined) => (g ? find('weapon', g.tpl)?.ancient?.sentient : undefined);
const meterVal = (s: RunState, id: string) => (find('meter', id) ? getMeter(s, id) : 0);

/** Awaken a dormant ancient weapon. Returns false if nothing to awaken. */
export function awaken(s: RunState, g: GearInst | undefined): boolean {
  if (!g || !g.dormant) return false;
  g.dormant = false;
  const sen = sentientOf(g);
  if (sen && g.loyalty === undefined) g.loyalty = sen.loyalty;
  bump(s, 'weapons_awakened');
  log(s, `${g.name} awakens${sen ? ` and speaks: its cause is ${sen.agenda}` : ''}.`, 'gold');
  return true;
}

/** Change a sentient weapon's loyalty (0..100). */
export function shiftLoyalty(g: GearInst, d: number) { g.loyalty = Math.max(0, Math.min(100, (g.loyalty ?? 50) + d)); }

export function installAncient() {
  registerAction<{ uid: string }>({
    id: 'smith_awaken', name: 'Awaken an ancient weapon', category: 'smithing',
    desc: 'Perform the waking it asks for, or (Expert smiths) wake it at your forge.',
    slots: (s, p) => (ritualReady(s, p?.uid) ? 2 : 4),
    available: (s, p) => {
      const dormant = st(s).gear.filter(g => g.dormant);
      if (!dormant.length) return 'hidden';
      if (!p?.uid) return 'Choose a dormant weapon';
      const g = gearById(s, p.uid);
      if (!g?.dormant) return 'It is not dormant';
      if (ritualReady(s, p.uid)) return true;
      if (smithRank(s) < 4) return find('weapon', g.tpl)?.ancient?.awaken.desc ?? 'It will not wake';
      const r = forgeReady(s); if (r !== true) return r;
      return hasHeat(s, 30) ? true : 'Not enough heat';
    },
    run: (s, p) => {
      const g = gearById(s, p.uid)!;
      if (ritualReady(s, p.uid)) { awaken(s, g); return { ok: true, msg: `${g.name} wakes.` }; }
      spendHeat(s, 30);
      const r = rollCheck(s, forgeCheck(18, 'awaken'));
      if (r.tier === 'success' || r.tier === 'crit') { awaken(s, g); return { ok: true, msg: `${g.name} wakes under your hammer.` }; }
      return { ok: true, msg: `${g.name} stays asleep.` };
    },
  });

  // immediate reaction when Morality/Honor moves away from (or toward) the wielded weapon's values
  for (const m of ['morality', 'honor'] as const) {
    registerMeterHook(m, (s, prev, next) => {
      const g = equippedWeapon(s); const sen = sentientOf(g);
      if (!g || g.dormant || !sen) return;
      const want = m === 'morality' ? sen.morality : sen.honor;
      if (want === undefined) return;
      const before = Math.abs(prev - want), after = Math.abs(next - want);
      if (after > before) shiftLoyalty(g, -Math.ceil((after - before) / 2));
      else if (after < before) shiftLoyalty(g, Math.floor((before - after) / 4));
    });
  }

  registerSeasonHook('smithing:sentient', 580, s => {
    const S = st(s);
    const eq = equippedWeapon(s);
    for (const g of [...S.gear]) {
      const sen = sentientOf(g);
      if (!sen || g.dormant) continue;
      if (g === eq) {
        const dm = Math.abs(meterVal(s, 'morality') - sen.morality);
        const dh = sen.honor === undefined ? 0 : Math.abs(meterVal(s, 'honor') - sen.honor);
        const worst = Math.max(dm, dh);
        shiftLoyalty(g, worst <= LOYALTY_TOLERANCE ? 2 : -Math.round((worst - LOYALTY_TOLERANCE) / 15));
        if ((g.loyalty ?? 0) > 0 && (g.loyalty ?? 0) < 25) log(s, `${g.name} grows restless in your hand.`, 'bad');
      }
      if ((g.loyalty ?? 0) <= 0 && !g.corrupting) {
        if (sen.morality <= -30) { g.corrupting = true; log(s, `${g.name} stops arguing and starts whispering. It is corrupting you.`, 'bad'); }
        else { removeGear(s, g.uid); s.flags[`abandoned:${g.tpl}`] = true; log(s, `${g.name} abandons you. One morning it is simply gone.`, 'bad'); continue; }
      }
      if (g.corrupting) {
        if ((g.loyalty ?? 0) >= 30) { g.corrupting = false; continue; }
        applyEffects(s, [{ op: 'res', id: 'corruption', amount: g === eq ? CORRUPT_EQUIPPED : CORRUPT_OWNED }]);
      }
    }
  });

  // calamity-tied weapons move the doom clock while wielded (runs before core:calamity at 900)
  registerSeasonHook('smithing:calamity_blades', 870, s => {
    const g = equippedWeapon(s);
    const cal = g && !g.dormant ? find('weapon', g.tpl)?.ancient?.calamity : undefined;
    if (!cal || !s.calamity.id || s.flags.calamity_averted) return;
    if (cal.id !== '*' && cal.id !== s.calamity.id) return;
    applyEffects(s, [{ op: 'doom', amount: cal.doomPerSeason }]);
  });
}

function ritualReady(s: RunState, uid: string | undefined) {
  const g = gearById(s, uid);
  const aw = g ? find('weapon', g.tpl)?.ancient?.awaken : undefined;
  return !!(g?.dormant && aw?.cond && evalCond(s, aw.cond));
}
