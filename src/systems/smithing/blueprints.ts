/**
 * Blueprints and the smithing journal (roadmap §6.16). Common patterns are known to every smith; fine and
 * masterwork patterns need a blueprint: from a blueprint book (study_tome), from studying a piece you own, or
 * from a master. The journal lists exactly the patterns the character knows, never one they have not found.
 */
import { z } from 'zod';
import { all, find, registerAction, registerActionOptions, registerEffect, rollCheck, DAY, type RunState } from '../../core';
import { st, gearById, gradeIdx, smithRank, learnBlueprint, knowsBlueprint } from './state';

const O = 'smithing';
/** Every pattern the character knows, by kind: the smithing journal. */
export function smithingJournal(s: RunState) {
  const known = (id: string) => knowsBlueprint(s, id);
  return {
    weapons: all('weapon').filter(w => !w.ancient && gradeIdx(w.grade) <= gradeIdx('masterwork') && known(w.id)).map(w => ({ id: w.id, name: w.name, grade: w.grade, type: w.type })),
    armor: all('armor').filter(a => gradeIdx(a.grade) <= gradeIdx('masterwork') && known(a.id)).map(a => ({ id: a.id, name: a.name, grade: a.grade, slot: a.slot })),
  };
}

export function installBlueprints() {
  registerEffect('learnBlueprint', (s, e, ctx) => {
    const t = find('weapon', e.template) ?? find('armor', e.template);
    if (!t) return;
    if (learnBlueprint(s, t.id)) ctx.notes.push(`Blueprint learned: ${t.name}`);
  }, { owner: O, schema: z.object({ op: z.literal('learnBlueprint'), template: z.string() }).strict() });

  registerAction<{ uid: string }>({
    id: 'smith_study_pattern', name: 'Study how a piece was made', category: 'smithing', slots: 0, minutes: 3 * DAY, fatigueKey: 'smith:study',
    desc: 'Take apart, in your head, a fine piece you own until you could make it yourself.',
    available: (s, p) => {
      if (smithRank(s) < 1) return 'hidden';
      if (!p?.uid) return 'Choose a piece';
      const g = gearById(s, p.uid); if (!g) return 'You do not have that';
      if (gradeIdx(g.grade) > gradeIdx('masterwork') || g.ancient) return 'No smith alive could copy that';
      if (knowsBlueprint(s, g.tpl)) return 'You already know this pattern';
      const need = gradeIdx(g.grade) + 1;
      return smithRank(s) >= need ? true : 'It is beyond your skill to understand yet';
    },
    run: (s, p) => {
      const g = gearById(s, p!.uid)!;
      const r = rollCheck(s, { dc: 10 + 3 * gradeIdx(g.grade), label: 'smith_study', using: [{ attr: 'intellect' }, { attr: 'might' }] });
      if (r.tier === 'fail') return { ok: true, msg: `You cannot work out how ${g.name} was made. Not yet.` };
      learnBlueprint(s, g.tpl);
      return { ok: true, msg: `You understand ${g.name} now: its pattern goes into your journal.` };
    },
  });
  registerActionOptions<{ uid: string }>('smith_study_pattern', s => st(s).gear.filter(g => !knowsBlueprint(s, g.tpl) && !g.ancient && gradeIdx(g.grade) <= gradeIdx('masterwork'))
    .map(g => ({ label: g.name, params: { uid: g.uid }, hint: g.grade })));
}
