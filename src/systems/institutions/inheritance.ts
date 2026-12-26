/**
 * S13.1: a successor made before schooling was told apart from family history still carries a predecessor's flags. A qualification of one's own is always written in
 * the institutions record, so for a successor a flag with no record behind it is inherited: it is kept as `family:…` and stops counting as theirs. Changes nothing
 * for anyone who is not a successor, and nothing on a second pass. No save version change.
 */
import { registerPostAction, registerSeasonHook, type RunState } from '../../core';
import { st } from './state';

export function settleInheritance(s: RunState) {
  if (!s.flags.successor_of) return;
  const S = st(s);
  const move = (k: string) => { if (s.flags[k] === undefined) return; s.flags[`family:${k}`] = s.flags[k]; delete s.flags[k]; };
  for (const k of Object.keys(s.flags)) {
    const [kind, id] = k.split(':');
    if (!id) continue;
    // a mastership nobody's record shows them holding was inherited with the flags
    if (kind === 'guild_leader' && !(S.guild?.id === id && S.guild.leader)) { delete s.flags[k]; continue; }
    if (kind === 'graduated' && !S.graduated.includes(id)) { move(k); move(`capstone:${id}`); }
    // (a capstone finished by somebody who never graduated is theirs alone too)
    else if (kind === 'capstone' && !S.graduated.includes(id) && S.academy?.id !== id && !S.dropouts.includes(id) && !S.expelled.includes(id)) move(k);
    else if (kind === 'expelled' && !S.expelled.includes(id)) move(k);
    else if (kind === 'dropout' && !S.dropouts.includes(id)) move(k);
  }
  if (!S.graduated.length) { move('graduated'); move('graduation_rank'); }
  if (!S.dropouts.length) move('dropout');
  // an entrance favour or a library privilege with no school of one's own behind it came with the flags
  if (!S.graduated.length && !S.dropouts.length && !S.expelled.length && !S.academy && !s.flags.favours_settled) {
    for (const k of Object.keys(s.flags)) if (/^(sponsor|recommendation|restricted_library)(:|$)/.test(k)) move(k);
  }
  s.flags.favours_settled = true;
}

export function installInheritance() {
  registerSeasonHook('institutions:inheritance', 50, settleInheritance);
  registerPostAction('institutions:inheritance', settleInheritance);
}
