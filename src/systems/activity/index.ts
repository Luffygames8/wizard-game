/**
 * Activity probes for the systems that hold private state. They feed the core Activity Log's before/after snapshot and are strictly READ-ONLY:
 * each reads `s.sys.<name>` only when it already exists (a snapshot must never create state), by plain property access, importing nothing
 * from another system. Probes return only numbers and ids (they run on every action); names are resolved later, and only for what changed.
 */
import { find, registerActivityNamer, registerActivityProbe, type RunState } from '../../core';

const get = <X,>(s: RunState, key: string) => s.sys[key] as X | undefined;
const nice = (x: string) => x.replace(/[_:]/g, ' ');

export function install() {
  registerActivityProbe('smithing', s => {
    const sm = get<{ gear?: { uid: string; name: string }[]; materials?: Record<string, number> }>(s, 'smithing'); if (!sm) return {};
    const counts: Record<string, number> = {}; const names: Record<string, string> = {};
    for (const g of sm.gear ?? []) { counts[`gear:${g.uid}`] = 1; names[`gear:${g.uid}`] = g.name; }   // names kept: a sold piece is gone by the time we write
    for (const [id, q] of Object.entries(sm.materials ?? {})) if (q > 0) counts[`material:${id}`] = q;
    return { counts, names };
  });
  registerActivityNamer('gear', (s, uid) => get<{ gear?: { uid: string; name: string }[] }>(s, 'smithing')?.gear?.find(g => g.uid === uid)?.name);
  registerActivityNamer('material', (_s, id) => find('material', id)?.name ?? nice(id));
  registerActivityProbe('alchemy', s => {
    const a = get<{ potions?: Record<string, number>; ingredients?: Record<string, number>; recipes?: string[] }>(s, 'alchemy'); if (!a) return {};
    const counts: Record<string, number> = {};
    for (const [id, q] of Object.entries(a.potions ?? {})) if (q > 0) counts[`potion:${id}`] = q;
    for (const [id, q] of Object.entries(a.ingredients ?? {})) if (q > 0) counts[`ingredient:${id}`] = q;
    return { counts, sets: { recipes: a.recipes ?? [] } };
  });
  registerActivityNamer('potion', (_s, id) => find('potion', id)?.name ?? nice(id));
  registerActivityNamer('ingredient', (_s, id) => find('ingredient', id)?.name ?? nice(id));
  registerActivityNamer('recipes', (_s, id) => find('recipe', id)?.name ?? nice(id));
  registerActivityProbe('magic', s => { const m = get<{ granted?: string[] }>(s, 'magic'); return m ? { sets: { spells: m.granted ?? [] } } : {}; });
  registerActivityNamer('spells', (_s, id) => find('spell', id)?.name ?? nice(id));
  registerActivityProbe('martial', s => { const m = get<{ styles?: string[] }>(s, 'martial'); return m ? { sets: { styles: m.styles ?? [] } } : {}; });
  registerActivityNamer('styles', (_s, id) => find('martialStyle', id)?.name ?? nice(id));
  registerActivityProbe('standing', s => {
    const t = get<{ titles?: Record<string, number>; feats?: Record<string, number> }>(s, 'standing'); if (!t) return {};
    return { sets: { titles: Object.keys(t.titles ?? {}), feats: Object.keys(t.feats ?? {}) } };
  });
  registerActivityNamer('titles', (_s, id) => find('title', id)?.name ?? nice(id));
  registerActivityNamer('feats', (_s, id) => find('feat', id)?.name ?? nice(id));
  registerActivityProbe('institutions', s => {
    const i = get<{ academy?: { id: string }; graduated?: string[]; guild?: { id: string } }>(s, 'institutions'); if (!i) return {};
    return { sets: { academy: i.academy ? [i.academy.id] : [], graduated: i.graduated ?? [], guild: i.guild ? [i.guild.id] : [] } };
  });
  registerActivityNamer('academy', (_s, id) => `You enrolled at ${find('academy', id)?.name ?? nice(id)}`);
  registerActivityNamer('graduated', (_s, id) => find('academy', id)?.name ?? nice(id));
  registerActivityNamer('guild', (_s, id) => `You joined ${find('guild', id)?.name ?? nice(id)}`);
  registerActivityProbe('beasts', s => { const b = get<{ party?: { uid: string; name: string }[] }>(s, 'beasts'); if (!b) return {}; const names: Record<string, string> = {}; for (const x of b.party ?? []) names[`beasts:${x.uid}`] = x.name; return { sets: { beasts: (b.party ?? []).map(x => x.uid) }, names }; });
  registerActivityNamer('beasts', (s, uid) => get<{ party?: { uid: string; name: string }[] }>(s, 'beasts')?.party?.find(x => x.uid === uid)?.name);
}
