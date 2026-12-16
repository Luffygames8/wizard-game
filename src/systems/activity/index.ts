/**
 * Activity probes for the systems that hold private state. They feed the core Activity Log's before/after snapshot and are strictly READ-ONLY:
 * each reads `s.sys.<name>` only when it already exists (a snapshot must never create state), by plain property access, importing nothing
 * from another system. Wording for a new spell, title or beast comes from content via `find`.
 */
import { find, registerActivityProbe, type RunState } from '../../core';

const get = <X,>(s: RunState, key: string) => s.sys[key] as X | undefined;
const nice = (x: string) => x.replace(/[_:]/g, ' ');

export function install() {
  registerActivityProbe('smithing', s => {
    const sm = get<{ gear?: { uid: string; name: string }[]; materials?: Record<string, number> }>(s, 'smithing'); if (!sm) return {};
    const counts: Record<string, number> = {}; const names: Record<string, string> = {};
    for (const g of sm.gear ?? []) { counts[`gear:${g.uid}`] = 1; names[`gear:${g.uid}`] = g.name; }
    for (const [id, q] of Object.entries(sm.materials ?? {})) if (q > 0) { counts[`material:${id}`] = q; names[`material:${id}`] = find('material', id)?.name ?? nice(id); }
    return { counts, names };
  });
  registerActivityProbe('alchemy', s => {
    const a = get<{ potions?: Record<string, number>; ingredients?: Record<string, number>; recipes?: string[] }>(s, 'alchemy'); if (!a) return {};
    const counts: Record<string, number> = {}; const names: Record<string, string> = {};
    for (const [id, q] of Object.entries(a.potions ?? {})) if (q > 0) { counts[`potion:${id}`] = q; names[`potion:${id}`] = find('potion', id)?.name ?? nice(id); }
    for (const [id, q] of Object.entries(a.ingredients ?? {})) if (q > 0) { counts[`ingredient:${id}`] = q; names[`ingredient:${id}`] = find('ingredient', id)?.name ?? nice(id); }
    const recipes = a.recipes ?? []; const rn: Record<string, string> = {}; for (const r of recipes) rn[`recipes:${r}`] = find('recipe', r)?.name ?? nice(r);
    return { counts, names: { ...names, ...rn }, sets: { recipes: [...recipes] } };
  });
  registerActivityProbe('magic', s => {
    const m = get<{ granted?: string[] }>(s, 'magic'); if (!m) return {};
    const spells = m.granted ?? []; const names: Record<string, string> = {}; for (const x of spells) names[`spells:${x}`] = find('spell', x)?.name ?? nice(x);
    return { sets: { spells: [...spells] }, names };
  });
  registerActivityProbe('martial', s => {
    const m = get<{ styles?: string[] }>(s, 'martial'); if (!m) return {};
    const st = m.styles ?? []; const names: Record<string, string> = {}; for (const x of st) names[`styles:${x}`] = find('martialStyle', x)?.name ?? nice(x);
    return { sets: { styles: [...st] }, names };
  });
  registerActivityProbe('standing', s => {
    const t = get<{ titles?: Record<string, number>; feats?: Record<string, number> }>(s, 'standing'); if (!t) return {};
    const names: Record<string, string> = {};
    const titles = Object.keys(t.titles ?? {}); for (const x of titles) names[`titles:${x}`] = find('title', x)?.name ?? nice(x);
    const feats = Object.keys(t.feats ?? {}); for (const x of feats) names[`feats:${x}`] = find('feat', x)?.name ?? nice(x);
    return { sets: { titles, feats }, names };
  });
  registerActivityProbe('institutions', s => {
    const i = get<{ academy?: { id: string }; graduated?: string[]; guild?: { id: string } }>(s, 'institutions'); if (!i) return {};
    const names: Record<string, string> = {}; const sets: Record<string, string[]> = {};
    sets.academy = i.academy ? [i.academy.id] : []; for (const x of sets.academy) names[`academy:${x}`] = `You enrolled at ${find('academy', x)?.name ?? nice(x)}`;
    sets.graduated = [...(i.graduated ?? [])]; for (const x of sets.graduated) names[`graduated:${x}`] = find('academy', x)?.name ?? nice(x);
    sets.guild = i.guild ? [i.guild.id] : []; for (const x of sets.guild) names[`guild:${x}`] = `You joined ${find('guild', x)?.name ?? nice(x)}`;
    return { sets, names };
  });
  registerActivityProbe('beasts', s => {
    const b = get<{ party?: { uid: string; name: string }[] }>(s, 'beasts'); if (!b) return {};
    const party = b.party ?? []; const names: Record<string, string> = {}; for (const x of party) names[`beasts:${x.uid}`] = x.name;
    return { sets: { beasts: party.map(x => x.uid) }, names };
  });
}
