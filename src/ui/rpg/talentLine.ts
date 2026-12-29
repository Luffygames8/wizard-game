/** The talents the awakening already told the player about, as one line, to read beside a choice they bear on. Nothing undiscovered is read. */
import { TALENT_LEVELS, type RunState } from '../../core';
import { awakeningState } from '../../systems/awakening';

export function talentLine(s: RunState): string {
  const talent = awakeningState(s)?.people.hero?.innate?.talent;
  if (!talent) return '';
  const all = Object.entries(talent).sort((a, b) => Number(b[1]) - Number(a[1])).map(([d, l]) => `${d[0].toUpperCase()}${d.slice(1)} ${TALENT_LEVELS[l] ?? l}`);
  return all.length ? `Your talents: ${all.join(', ')}.` : '';
}
