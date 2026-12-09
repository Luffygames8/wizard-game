/**
 * Content database. Content files export `content(type, [...])` (see data/schemas.ts) and are
 * auto-discovered by core/boot.ts; tests can call registerContent directly.
 */
import { SCHEMAS, type ContentType, type ContentOf } from '../data/schemas';
import { REG } from './registry';

const store = new Map<ContentType, Map<string, unknown>>();
const raw: { type: ContentType; items: unknown[]; file: string }[] = [];

export function registerContent(type: ContentType, items: unknown[], file = 'inline') {
  if (!SCHEMAS[type]) throw new Error(`unknown content type "${type}" in ${file}`);
  raw.push({ type, items, file });
  const m = store.get(type) ?? new Map();
  for (const it of items) {
    const parsed = SCHEMAS[type].safeParse(it);
    const obj = (parsed.success ? parsed.data : it) as { id: string };
    m.set(obj.id, obj);
    if (type === 'artifact' && parsed.success) mirrorArtifact(obj as unknown as ContentOf<'artifact'>);
  }
  store.set(type, m);
}
const ARTIFACT_VALUE: Record<string, number> = { common: 100, uncommon: 250, rare: 600, epic: 1500, legendary: 4000 };
/** Artifacts live in the inventory like items: mirror each as an unstackable item so mods, tags and item conditions see it. */
function mirrorArtifact(a: ContentOf<'artifact'>) {
  const items = store.get('item') ?? new Map<string, unknown>();
  items.set(a.id, { id: a.id, name: a.name, desc: a.desc, kind: 'misc', value: ARTIFACT_VALUE[a.rarity] ?? 600, rarity: a.rarity,
    effects: [], tags: [...a.tags, 'artifact'], mods: a.mods, stack: false, illegal: false, art: a.art });
  store.set('item', items);
}
export function get<T extends ContentType>(type: T, id: string): ContentOf<T> {
  const v = store.get(type)?.get(id);
  if (!v) throw new Error(`missing ${type} "${id}"`);
  return v as ContentOf<T>;
}
export function find<T extends ContentType>(type: T, id: string | undefined): ContentOf<T> | undefined {
  return id ? (store.get(type)?.get(id) as ContentOf<T> | undefined) : undefined;
}
export function all<T extends ContentType>(type: T): ContentOf<T>[] {
  return [...(store.get(type)?.values() ?? [])] as ContentOf<T>[];
}
export function clearContent() { store.clear(); raw.length = 0; }

export interface ValidationIssue { file: string; type: string; id: string; path: string; message: string }

/** Full validation: schema, duplicate ids, unknown effect ops / condition keys, and basic cross-references. */
export function validateContent(): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const seen = new Map<string, string>();
  for (const { type, items, file } of raw) {
    for (const it of items) {
      const id = (it as { id?: string })?.id ?? '?';
      const key = `${type}:${id}`;
      if (seen.has(key)) issues.push({ file, type, id, path: 'id', message: `duplicate id (also in ${seen.get(key)})` });
      seen.set(key, file);
      const r = SCHEMAS[type].safeParse(it);
      if (!r.success) for (const e of r.error.issues) issues.push({ file, type, id, path: e.path.join('.'), message: e.message });
      walk(it, '', (path, v, kind) => {
        if (kind === 'effect') {
          const op = (v as { op: string }).op;
          const reg = REG.effects.get(op);
          if (!reg) issues.push({ file, type, id, path, message: `unknown effect op "${op}"` });
          else if (reg.schema) { const p = reg.schema.safeParse(v); if (!p.success) issues.push({ file, type, id, path, message: `bad args for "${op}": ${p.error.issues[0]?.message}` }); }
        } else {
          for (const k of Object.keys(v as object)) {
            const reg = REG.conditions.get(k);
            if (!reg) issues.push({ file, type, id, path, message: `unknown condition "${k}"` });
            else if (reg.schema) { const p = reg.schema.safeParse((v as Record<string, unknown>)[k]); if (!p.success) issues.push({ file, type, id, path: `${path}.${k}`, message: `bad arg for condition "${k}": ${p.error.issues[0]?.message}` }); }
          }
        }
      });
    }
  }
  // cross references
  for (const loc of all('location')) {
    if (!find('region', loc.region)) issues.push({ file: '-', type: 'location', id: loc.id, path: 'region', message: `unknown region ${loc.region}` });
    for (const [to] of Object.entries(loc.connections)) {
      const other = find('location', to);
      if (!other) issues.push({ file: '-', type: 'location', id: loc.id, path: 'connections', message: `unknown location ${to}` });
      else if (other.connections[loc.id] === undefined) issues.push({ file: '-', type: 'location', id: loc.id, path: 'connections', message: `route to ${to} is one-way` });
    }
  }
  for (const sp of all('spell')) if (!find('school', sp.school)) issues.push({ file: '-', type: 'spell', id: sp.id, path: 'school', message: `unknown school ${sp.school}` });
  for (const t of all('technique')) if (!find('martialStyle', t.style)) issues.push({ file: '-', type: 'technique', id: t.id, path: 'style', message: `unknown style ${t.style}` });
  for (const c of all('class')) if (!find('powerSystem', c.powerSystem)) issues.push({ file: '-', type: 'class', id: c.id, path: 'powerSystem', message: `unknown power system ${c.powerSystem}` });
  return issues;
}

/** Walks content looking for effect arrays (objects with "op") and condition objects (keys cond/show/enable/trigger/requires…). */
const COND_KEYS = new Set(['cond', 'show', 'enable', 'trigger', 'joinCond', 'grantedBy', 'travelCond']);
function walk(v: unknown, path: string, visit: (path: string, v: unknown, kind: 'effect' | 'cond') => void, inCond = false) {
  if (Array.isArray(v)) { v.forEach((x, i) => walk(x, `${path}[${i}]`, visit, inCond)); return; }
  if (!v || typeof v !== 'object') return;
  const o = v as Record<string, unknown>;
  if (inCond) {
    visit(path, o, 'cond');
    for (const k of ['all', 'any']) if (Array.isArray(o[k])) (o[k] as unknown[]).forEach((c, i) => walk(c, `${path}.${k}[${i}]`, visit, true));
    if (o.not) walk(o.not, `${path}.not`, visit, true);
    return;
  }
  if (typeof o.op === 'string') {
    visit(path, o, 'effect');
    if (o.op === 'if') { walk(o.cond, `${path}.cond`, visit, true); walk(o.then, `${path}.then`, visit); walk(o.else, `${path}.else`, visit); return; }
  }
  for (const [k, x] of Object.entries(o)) {
    if (COND_KEYS.has(k) && x && typeof x === 'object' && !Array.isArray(x)) walk(x, `${path}.${k}`, visit, true);
    else walk(x, path ? `${path}.${k}` : k, visit);
  }
}

// ---------------------------------------------------------------- reference checking (Phase 3)
/** effect op -> [arg field, content type(s)] whose ids must exist. '*' and '$…' values are wildcards. */
const EFFECT_REFS: Record<string, [string, ContentType[]][]> = {
  rel: [['npc', ['npc']]], item: [['id', ['item']]], artifact: [['id', ['artifact']]], weapon: [['id', ['weapon', 'armor']]], material: [['id', ['material']]], ingredient: [['id', ['ingredient']]],
  potion: [['id', ['potion']]], learnRecipe: [['recipe', ['recipe']]], learnSchool: [['school', ['school']]], schoolXp: [['school', ['school']]],
  learnSpell: [['spell', ['spell']]], learnStyle: [['style', ['martialStyle']]], styleXp: [['style', ['martialStyle']]],
  beast: [['id', ['beast']]], egg: [['id', ['egg']]], tame: [['beast', ['beast']]], feat: [['id', ['feat']]], title: [['id', ['title']]],
  nobleRank: [['to', ['nobleRank']]], decree: [['id', ['decree']]], enroll: [['academy', ['academy']]], joinGuild: [['guild', ['guild']]],
  offerContract: [['contract', ['contract']]], enterDungeon: [['dungeon', ['dungeon']]], loot: [['table', ['lootTable']]],
  combat: [['enemy', ['enemy', 'arenaFighter', 'beast']]], injury: [['id', ['injury']]], cure: [['id', ['injury']]],
  schedule: [['event', ['event']]], startEvent: [['event', ['event']]], chain: [['id', ['eventChain']]],
  discover: [['location', ['location']]], travel: [['location', ['location']]], win: [['path', ['winPath']]], meter: [['id', ['meter']]],
};
const COND_REFS: Record<string, ContentType[]> = {
  spell: ['spell'], recipe: ['recipe'], feat: ['feat'], title: ['title'], injury: ['injury'], seen: ['event'],
  class: ['class'], race: ['race'], location: ['location'], region: ['region'], calamity: ['calamity'], potion: ['potion'], item: ['item'],
};
/** Checks that every id referenced by effects/conditions exists. Run after ALL content is loaded. */
export function validateRefs(): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const has = (types: ContentType[], id: string) => id.startsWith('$') || id === '*' || id.startsWith('tag:') || types.some(t => store.get(t)?.has(id));
  for (const { type, items, file } of raw) {
    for (const it of items) {
      const id = (it as { id?: string })?.id ?? '?';
      const sel = type === 'event' ? (it as { npc?: { id?: string } }).npc?.id : undefined;
      if (sel && !has(['npc'], sel)) issues.push({ file, type, id, path: 'npc.id', message: `unknown npc "${sel}"` });
      walk(it, '', (path, v, kind) => {
        if (kind === 'effect') {
          const e = v as Record<string, unknown>;
          for (const [field, types] of EFFECT_REFS[e.op as string] ?? []) {
            const ref = e[field];
            if (typeof ref === 'string' && !has(types, ref)) issues.push({ file, type, id, path, message: `${e.op}: unknown ${types.join('/')} "${ref}"` });
          }
          if (e.op === 'chain' && typeof e.id === 'string' && typeof e.to === 'string') {
            const ch = store.get('eventChain')?.get(e.id) as { steps: { id: string }[] } | undefined;
            if (ch && !['start', 'done', 'failed'].includes(e.to) && !ch.steps.some(st => st.id === e.to)) issues.push({ file, type, id, path, message: `chain ${e.id} has no step "${e.to}"` });
          }
        } else {
          for (const [k, arg] of Object.entries(v as object)) {
            const types = COND_REFS[k];
            if (!types) continue;
            for (const ref0 of Array.isArray(arg) ? arg : [arg]) { const ref = ref0 && typeof ref0 === 'object' && 'id' in ref0 ? (ref0 as { id: unknown }).id : ref0; if (typeof ref === 'string' && !has(types, ref)) issues.push({ file, type, id, path: `${path}.${k}`, message: `condition ${k}: unknown ${types.join('/')} "${ref}"` }); }
          }
        }
      });
    }
  }
  return issues;
}
