/** Smithing (§8) — Agent E. See NOTES.md for the public API. */
import { z } from 'zod';
import { find } from '../../core/db';
import { registerEffect, registerPostAction, registerRunStart } from '../../core/registry';
import { endRun } from '../../core/run';
import { gainXp, openTrack, track } from '../../core/progress';
import {
  st, TRACK, ensureTrack, matQty, addMat, makeGear, addGear, gearById, equippedWeapon, syncForge, isBlacksmith,
} from './state';
import { installForge } from './forge';
import { installCommissions } from './commissions';
import { installAncient, awaken } from './ancient';
import { installGear } from './gear';
import { installOptions } from './options';
import { installSmithingItems } from './items';
import { installBlueprints } from './blueprints';

const O = 'smithing';

export function install() {
  installOptions();
  installSmithingItems();
  installBlueprints();
  registerEffect('smithXp', (s, e, ctx) => { ensureTrack(s); gainXp(s, TRACK, e.amount, e.source ?? 'event', ctx.scale); },
    { owner: O, schema: z.object({ op: z.literal('smithXp'), amount: z.number(), source: z.string().optional() }).strict() });
  registerEffect('material', (s, e, ctx) => {
    const q = e.qty ?? 1;
    addMat(s, e.id, q);
    ctx.notes.push(`${q > 0 ? '+' : ''}${q} ${find('material', e.id)?.name ?? e.id}`);
  }, {
    owner: O, schema: z.object({ op: z.literal('material'), id: z.string(), qty: z.number().int().optional() }).strict(),
    affordable: (s, e) => (e.qty ?? 1) >= 0 || matQty(s, e.id) >= -(e.qty ?? 1),
  });
  registerEffect('weapon', (s, e, ctx) => {
    const g = makeGear(s, e.id);
    if (!g) { ctx.notes.push(`Unknown weapon ${e.id}`); return; }
    addGear(s, g);
    ctx.notes.push(`Gained ${g.name}${g.dormant ? ' (dormant)' : ''}`);
  }, { owner: O, schema: z.object({ op: z.literal('weapon'), id: z.string() }).strict() });
  registerEffect('awakenWeapon', (s, e, ctx) => {
    const S = st(s);
    const g = e.weapon === '*' ? (equippedWeapon(s)?.dormant ? equippedWeapon(s) : S.gear.find(x => x.dormant))
      : gearById(s, e.weapon) ?? S.gear.find(x => x.tpl === e.weapon && x.dormant);
    if (awaken(s, g)) ctx.notes.push(`${g!.name} awakens`);
  }, { owner: O, schema: z.object({ op: z.literal('awakenWeapon'), weapon: z.string() }).strict() });

  installForge();
  installCommissions();
  installAncient();
  installGear();

  // Blacksmiths start at Novice; a class startEffect { op:'flag', id:'forge', value:1 } gives the starting forge here.
  registerRunStart('smithing:start', 500, s => {
    if (find('class', s.hero.class)?.powerSystem === 'smithing' && !track(s, TRACK)) openTrack(s, TRACK, 'smithing', { rank: 1 });
    if (isBlacksmith(s) || s.flags.forge) syncForge(s);
  });

  // Blacksmith win path (§3): a Legendary weapon you forged (or reforged) is in your hand when a legendary threat is ended or a throne won.
  registerPostAction('smithing:legendary_blade', s => {
    if (!s.sys[O] || !(s.flags.legend_completed || s.flags.throne_won)) return;
    const w = equippedWeapon(s);
    if (w && w.grade === 'legendary' && (w.forgedBy === 'hero' || w.reforgedBy === 'hero')) {
      endRun(s, 'win', 'legendary_forging', `${w.name}, forged by your own hand, is raised over a saved world. Its name will outlive yours.`);
    }
  });
}

export * from './preview';
export { applyEquip, applyUnequip, canEquip } from './gear';
