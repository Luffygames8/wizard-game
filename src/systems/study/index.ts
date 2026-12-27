/**
 * Shared study and training model (roadmap §5.1, §6.7) and accomplishment routes open to every discipline:
 *  - `study`: a session, a day or a week on any discipline; progress has diminishing returns per session and per
 *    day and scales with talent, affinity (via core learningMult), mastery, teacher, facilities, fatigue and focus.
 *  - `take_examination`: when a rank waits on proof, a teacher (a close NPC here) or an institution (academy,
 *    library, guild hall) can examine you; passing proves the rank.
 *  - `write_treatise`: research accomplishments; research also feeds your strongest other discipline.
 *  - exploration XP from travel and exploring, proven by discovering new places.
 */
import { deed } from '../../core/deeds';
import { z } from 'zod';
import {
  registerAction, registerActionOptions, registerPostAction, find, all, tracks, track, openTrack, gainXp, recordAccomplishment, capped,
  gainCharXp, rollCheck, applyEffects, newCtx, sys, log, HOUR, DAY, WEEK, xpToNext, isOpeningLife, learningMult, type RunState, type Track, rollPro, trialResult,
} from '../../core';
import { registerCapability } from '../../core/capabilities';

const O = 'study';
/** Disciplines anyone can open by studying (single-track systems). Magic schools, styles, bonds and faiths open through their own systems. */
export const OPENABLE: Record<string, string> = { alchemy: 'alchemy', smithing: 'smithing', martial: 'martial', exploration: 'exploration', research: 'research' };
export const SPANS = { session: 3 * HOUR, day: DAY, week: WEEK } as const;
export type Span = keyof typeof SPANS;

const here = (s: RunState) => find('location', s.location);
/** A teacher here: an NPC at this location you are close to (relation 30+). */
export function teacherHere(s: RunState) {
  return Object.values(s.npcs).find(n => n.alive && n.location === s.location && (s.relations[n.id]?.value ?? 0) >= 30);
}
export function facilities(s: RunState, system: string) {
  const sv = here(s)?.services ?? [];
  const has = (x: string) => sv.some(v => v === x || v.startsWith(`${x}:`));
  let f = 1;
  if (has('academy') || has('library')) f += 0.25;
  if ((system === 'smithing' && has('forge')) || (system === 'alchemy' && (has('apothecary') || has('market'))) || (system === 'martial' && (has('arena') || has('guild')))) f += 0.15;
  return f;
}
/** Effective study hours with diminishing returns: within a session, per day, and across consecutive days. */
export function effectiveHours(minutes: number) {
  const days = Math.floor(minutes / DAY);
  const rest = minutes - days * DAY;
  const session = (h: number) => 4 * Math.log(1 + Math.min(h, 10) / 4);   // 3h → 2.2, 8h → 4.4, 10h cap
  let eff = 0;
  for (let d = 0; d < days; d++) eff += session(8) / (1 + 0.06 * d);
  if (rest > 0) eff += session(rest / HOUR) / (1 + 0.06 * days);
  return eff;
}
export interface StudyResult { xp: number; mult: number; hours: number }
/** The shared model: how much a stretch of study is worth for a track right now. */
export function studyValue(s: RunState, t: Track, minutes: number): StudyResult {
  const hours = effectiveHours(minutes);
  const mastery = 1 / (1 + 0.2 * t.rank);
  const teacher = teacherHere(s) ? 1.3 : 1;
  const st = s.res.stamina, sa = s.res.sanity;
  const fatigue = st ? 0.5 + 0.5 * (st.cur / Math.max(1, st.max)) : 1;
  const focus = sa ? 0.6 + 0.4 * (sa.cur / Math.max(1, sa.max)) : 1;
  const mult = mastery * teacher * facilities(s, t.system) * fatigue * focus;
  return { xp: Math.round(hours * 6 * mult * 10) / 10, mult, hours };
}
export const studyCap = (t: Track) => 60 + 30 * t.rank;

function studyKeys(s: RunState): { key: string; system: string }[] {
  const out = Object.entries(tracks(s)).map(([key, t]) => ({ key, system: t.system }));
  for (const [key, system] of Object.entries(OPENABLE)) if (!out.some(o => o.key === key) && find('powerSystem', system)) out.push({ key, system });
  return out;
}
const label = (key: string) => key.replace(/^[a-z]+:/, '').replace(/_/g, ' ');

/** Tomes in your pack that you can study (roadmap §6.16). */
export const studiableTomes = (s: RunState) => s.inventory.filter(i => i.qty > 0 && find('item', i.id)?.study);
export function installTomes() {
  registerAction<{ item: string }>({
    id: 'study_tome', name: 'Study a tome', category: 'study', slots: 0, fatigueKey: (_s, p) => `tome:${p?.item}`,
    minutes: (s: RunState, p?: { item: string }) => (find('item', p?.item)?.study?.days ?? 7) * DAY,
    desc: 'Work through a book until you understand it. You keep the book.',
    available: (s, p) => {
      if (!studiableTomes(s).length) return 'hidden';
      if (!p?.item) return 'Choose a tome';
      const d = find('item', p.item);
      if (!d?.study || !s.inventory.some(i => i.id === p.item && i.qty > 0)) return 'You do not have that book';
      return s.flags[`studied:${p.item}`] ? 'You have learned all it can teach' : true;
    },
    run: (s, p, ctx) => {
      const d = find('item', p!.item)!; const st = d.study!;
      const tries = (s.flags[`tome_tries:${d.id}`] as number | undefined) ?? 0;
      const subj = st.subject ? tracks(s)[st.subject] ?? tracks(s)[`school:${st.subject}`] : undefined;
      const r = rollCheck(s, { dc: Math.max(6, st.dc - 2 * tries - (subj?.rank ?? 0)), label: 'study_tome', using: [{ attr: 'intellect' }, { attr: 'willpower' }] });
      if (r.tier === 'fail') { s.flags[`tome_tries:${d.id}`] = tries + 1; return { ok: true, msg: `${d.name} defeats you for now, but each reading gets you further.` }; }
      applyEffects(s, st.effects as never, ctx);
      s.flags[`studied:${d.id}`] = true;
      gainCharXp(s, 15 + 10 * ['common', 'uncommon', 'rare', 'epic', 'legendary'].indexOf(d.rarity), 'study');
      return { ok: true, msg: `You master ${d.name}.` };
    },
  });
  registerActionOptions<{ item: string }>('study_tome', s => studiableTomes(s).filter(i => !s.flags[`studied:${i.id}`])
    .map(i => { const d = find('item', i.id)!; return { label: d.name, params: { item: i.id }, hint: `${d.rarity} · ${d.study!.days} days` }; }));
}

export function install() {
  installTomes();
  // contracts and events can ask for any discipline, or for a plain attribute (roadmap Phase 5: non-combat work)
  registerCapability('discipline', (s, cap: { discipline: string; rank: number }) => Object.entries(tracks(s))
    .filter(([k, t]) => t.rank >= cap.rank && (cap.discipline === '*' || k === cap.discipline || t.system === cap.discipline))
    .map(([k, t]) => ({ id: `discipline:${k}`, label: `${label(k)} (rank ${t.rank})`, system: 'study', bonus: t.rank })));
  registerCapability('attrMin', (s, cap: { attrMin: string; min: number }) => {
    const v = (s.hero.attrs as Record<string, number>)[cap.attrMin] ?? 0;
    return v >= cap.min ? [{ id: `attr:${cap.attrMin}`, label: `${cap.attrMin[0].toUpperCase()}${cap.attrMin.slice(1)} ${v}`, system: 'hero', bonus: Math.floor(v / 6) }] : [];
  });
  registerAction<{ key: string; span: Span }>({
    id: 'study', name: 'Study or train', category: 'study', slots: 1, fatigueKey: (_s, p) => (p?.key ? `study:${p.key}` : undefined),
    minutes: (_s, p) => SPANS[p?.span ?? 'day'] ?? DAY,
    desc: 'Work at any discipline. Longer stretches help, with diminishing returns; talent, affinity, a teacher and good facilities help more.',
    available: (s, p) => {
      if (!p?.key) return 'Choose what to study';
      if (!(p.span in SPANS)) return 'Choose how long';
      const k = studyKeys(s).find(x => x.key === p.key);
      return k ? true : 'You cannot study that yet';
    },
    run: (s, p, ctx) => {
      const k = studyKeys(s).find(x => x.key === p!.key)!;
      const t = track(s, k.key) ?? openTrack(s, k.key, k.system);
      const v = studyValue(s, t, SPANS[p!.span]);
      const amt = capped(s, `study:${k.key}`, v.xp, studyCap(t));
      // S17: in opening-test lives the season's limit bends, inside gainXp, so the study is handed over as it was done
      const grown = isOpeningLife(s);
      const r = gainXp(s, k.key, grown ? v.xp : amt, 'self_study', ctx.scale, { cap: studyCap(t) });
      gainCharXp(s, Math.round(amt / 2), 'study');
      if (k.system === 'research' && r.gained > 0) {
        // research feeds your strongest other discipline
        const best = Object.entries(tracks(s)).filter(([key]) => key !== 'research').sort((a, b) => b[1].rank - a[1].rank)[0];
        // what spills over is taken before research's own quickness, so that two talents never multiply each other
        if (best) gainXp(s, best[0], Math.round(r.gained / 4 / (grown ? learningMult(s, t, k.key) : 1)), 'self_study');
      }
      applyEffects(s, [{ op: 'res', id: 'stamina', amount: -Math.min(15, Math.ceil(SPANS[p!.span] / DAY) * 2) }], ctx);
      const msg = (grown ? !r.gained && !t.ready : amt <= 0) ? `You go over ${label(k.key)} again, but nothing new sinks in this season.` : t.ready ? `You have learned all study can teach for now: prove it (${label(k.key)}).` : `You study ${label(k.key)} (+${r.gained} XP).`;
      return { ok: true, msg };
    },
  });
  registerActionOptions<{ key: string; span: Span }>('study', s => studyKeys(s).flatMap(({ key }) => (['session', 'day', 'week'] as Span[]).map(span => ({
    label: `${label(key)}: ${span === 'session' ? 'a session' : span === 'day' ? 'a day' : 'a week'}`, params: { key, span }, group: label(key),
    hint: track(s, key) ? `rank ${track(s, key)!.rank}${track(s, key)!.ready ? ' · needs proof' : ''}` : 'not yet begun',
  }))));

  registerAction<{ key: string }>({
    id: 'take_examination', name: 'Take an examination', category: 'study', slots: 0, minutes: DAY,
    desc: 'When study has taken you as far as it can, a teacher or an institution can test you. Passing proves the rank.',
    available: (s, p) => {
      const ready = Object.entries(tracks(s)).filter(([, t]) => t.ready && t.gate === 'proof');
      if (!ready.length) return 'hidden';
      if (!p?.key) return 'Choose a discipline';
      const t = track(s, p.key);
      if (!t?.ready || t.gate !== 'proof') return 'Not ready for examination';
      const sv = here(s)?.services ?? [];
      return teacherHere(s) || sv.some(x => /^(academy|library|guild)/.test(x)) ? true : 'No teacher or institution here to examine you';
    },
    run: (s, p) => {
      const t = track(s, p!.key)!;
      const attr = ['martial', 'style'].includes(t.system) ? 'might' : t.system === 'exploration' ? 'agility' : t.system === 'faith' ? 'willpower' : 'intellect';
      const res = rollCheck(s, { dc: 10 + 2 * t.rank, using: [{ attr }] } as never);
      const st = sys<Record<string, number>>(s, 'exams', () => ({}));
      st[p!.key] = (st[p!.key] ?? 0) + 1;
      if (res.tier === 'crit' || res.tier === 'success') {
        recordAccomplishment(s, p!.key, 'examination');
        deed(s, { craft: t.system === 'bond' ? 'beasts' : t.system === 'style' ? 'martial' : t.system, kind: 'exam', diff: t.rank });
        gainCharXp(s, 60, 'study');
        s.hero.char?.education.push({ kind: 'exam', place: s.location, fromTurn: s.clock.turn, result: `passed ${label(p!.key)} rank ${t.rank}` });
        return { ok: true, msg: `You pass the examination in ${label(p!.key)}.` };
      }
      applyEffects(s, [{ op: 'res', id: 'sanity', amount: -3 }], newCtx());
      return { ok: true, msg: 'You fail the examination. More study, and try again.' };
    },
  });
  registerActionOptions<{ key: string }>('take_examination', s => Object.entries(tracks(s)).filter(([, t]) => t.ready && t.gate === 'proof')
    .map(([key, t]) => ({ label: label(key), params: { key }, hint: `DC ${10 + 2 * t.rank}` })));

  registerAction({
    id: 'write_treatise', name: 'Write a treatise', category: 'study', slots: 0, minutes: 2 * WEEK,
    desc: 'Two weeks of research, written up. A sound treatise is an accomplishment.',
    available: s => {
      const t = track(s, 'research');
      if (!t || t.rank < 1) return 'hidden';
      return (here(s)?.services ?? []).some(x => /^(academy|library)/.test(x)) ? true : 'You need a library or an academy';
    },
    run: s => {
      const t = track(s, 'research')!;
      const res = rollPro(s, { dc: 11 + 2 * t.rank, using: [{ attr: 'intellect' }] } as never, 'research', 'research', true);
      // no trial stands between a scholar's ranks, so it is the written work that failed which teaches
      trialResult(s, 'research', t.rank, res.tier === 'crit' || res.tier === 'success');
      if (res.tier === 'crit' || res.tier === 'success') { gainXp(s, 'research', 40, 'thesis'); gainCharXp(s, 80, 'research'); deed(s, { craft: 'research', kind: 'treatise', diff: t.rank }); return { ok: true, msg: 'Your treatise is well received.' }; }
      gainXp(s, 'research', 10, 'self_study');
      return { ok: true, msg: 'The treatise does not hold together. You learn from the attempt.' };
    },
  });

  // exploration: journeys and exploring train it; discovering new places proves it (adults only: children explore through play)
  registerPostAction('study:exploration', s => {
    const st = sys<{ known: number; travels: number; explores: number }>(s, 'exploration', () => ({ known: s.discovered.length, travels: s.stats.travels ?? 0, explores: s.stats.explores ?? 0 }));
    const travels = s.stats.travels ?? 0, explores = s.stats.explores ?? 0, known = s.discovered.length;
    if (s.hero.class) {
      const gains: [number, string][] = [];
      if (travels > st.travels) gains.push([8 * (travels - st.travels), 'travel']);
      if (explores > st.explores) gains.push([12 * (explores - st.explores), 'explore']);
      if (known > st.known) gains.push([30 * (known - st.known), 'discovery']);
      if (gains.length) { if (!track(s, 'exploration')) openTrack(s, 'exploration', 'exploration'); for (const [xp, src] of gains) gainXp(s, 'exploration', xp, src); }
    }
    st.travels = travels; st.explores = explores; st.known = known;
  });
  void z; void all; void log; void xpToNext;
}
