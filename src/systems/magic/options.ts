/** Parameter choices for magic actions (UI pickers, bots). Behaviour lives in index.ts. */
import { registerActionOptions } from '../../core/registry';
import { all, find } from '../../core/db';
import type { RunState } from '../../core/state';
import { canStartSchool, knownSchools, rankLabel, schoolName, tierOf, usableSpells } from './lib';
import { breakthroughPlan } from './trial';
import { isCastable, mentorFor, tomeSchool } from './index';

const schoolOpts = (s: RunState) => knownSchools(s).map(k => ({ label: schoolName(k.id), params: { school: k.id }, hint: `${rankLabel(k.rank)} · ${Math.floor(k.track.xp)} XP` }));

export function installOptions() {
  registerActionOptions('magic_study', schoolOpts);
  registerActionOptions('magic_practice', schoolOpts);
  registerActionOptions('magic_meditate', schoolOpts);
  registerActionOptions('magic_mentor', s => knownSchools(s).map(k => {
    const m = mentorFor(s, k.id);
    return { label: schoolName(k.id), params: { school: k.id }, hint: m ? `${m.npc ? s.npcs[m.npc]?.name ?? 'Mentor' : 'Paid tutor'} · ${m.cost} gold` : 'No mentor here' };
  }));
  registerActionOptions('magic_begin', s => all('school').filter(d => canStartSchool(s, d.id) === true)
    .map(d => ({ label: d.name, params: { school: d.id }, hint: `Tier ${d.tier} · primers ${10 * tierOf(d.id)} gold` })));
  registerActionOptions('magic_read_tome', s => s.inventory.filter(i => i.qty > 0 && tomeSchool(i.id))
    .map(i => ({ label: find('item', i.id)?.name ?? i.id, params: { item: i.id }, hint: schoolName(tomeSchool(i.id)!) })));
  registerActionOptions('magic_breakthrough', s => knownSchools(s).filter(k => k.track.ready).flatMap(k => {
    const p = breakthroughPlan(s, k.id);
    const name = `${schoolName(k.id)} → ${p?.toRankName ?? 'next rank'}`;
    if (!p) return [];
    if (p.step === 'guide') {
      const o = [{ label: `${name}: seek a teacher`, params: { school: k.id, via: 'teacher' }, hint: p.teacher.free ? 'A friend will guide you for free' : `${p.teacher.gold} gold` }];
      if (p.text.available) o.push({ label: `${name}: study a text`, params: { school: k.id, via: 'text' }, hint: `Costs ${p.text.sanity} sanity${p.text.corruption ? `, ${p.text.corruption} corruption` : ''}` });
      return o;
    }
    if (p.step === 'reagents') {
      const o = [{ label: `${name}: buy reagents`, params: { school: k.id, via: 'gold' }, hint: `${p.reagents.gold} gold` }];
      if (p.reagents.item) o.push({ label: `${name}: use ${find('item', p.reagents.item)?.name ?? p.reagents.item}`, params: { school: k.id, via: 'item' }, hint: 'From your pack' });
      return o;
    }
    return [{ label: `${name}: face the trial`, params: { school: k.id } as { school: string; via?: string }, hint: `Odds: ${p.odds.text}` }];
  }));
  registerActionOptions('magic_cast', s => usableSpells(s).filter(isCastable)
    .map(sp => ({ label: sp.name, params: { spell: sp.id }, hint: `${sp.cost} mana · ${sp.utility?.desc ?? sp.kind}` })));
}
