/**
 * Who a child is growing into. Every choice in the small and yearly moments leans one way: k kind, b bold, c careful, q curious (one letter per choice,
 * in order). A warm choice brings that person closer and leaves one mark; any other choice leaves two, so no answer is simply the worse one.
 * Enough marks of one kind and something comes of it, once (temper.content.ts).
 */
export type Temper = 'kind' | 'bold' | 'careful' | 'curious';
export const TEMPERS: readonly Temper[] = ['kind', 'bold', 'careful', 'curious'];
export const TEMPER_NAME: Record<Temper, string> = { kind: 'Kind', bold: 'Bold', careful: 'Careful', curious: 'Curious' };
export const TEMPER_AT = 6;
const LETTER: Record<string, Temper> = { k: 'kind', b: 'bold', c: 'careful', q: 'curious' };

export const LEANS: Record<string, string> = {
  sm_loaf: 'kcb', sm_boots: 'cqb', sm_roof: 'bqc', sm_ink: 'kqc', sm_goose: 'bqc', sm_mitten: 'kbq', sm_wheel: 'bqc', sm_neighbours: 'qcq',
  sm_swarm: 'cbq', sm_stray: 'ckk', sm_oil: 'ckq', sm_asked: 'bcq', sm_rain: 'qbc',
  yr_wall: 'cbq', yr_den: 'bqc', yr_river: 'qqc', yr_bread: 'cqb', yr_race: 'bkq', yr_letter: 'ckq', yr_slip: 'cbk', yr_question: 'qkb',
  yr_accounts: 'cbq', yr_dare: 'cbk', yr_gone: 'kqc', yr_small_one: 'bqc', yr_boundary: 'kqq', yr_night: 'kqc', yr_quarrel: 'kqc', yr_apprentice: 'qkb',
  yr_lamed: 'kqc', yr_advice: 'bcq', yr_last: 'bkc', yr_teach_me: 'bcc', yr_river_back: 'bcq', yr_wall_back: 'kkc', yr_den_back: 'kqb',
  yr_slip_back: 'kqc', yr_question_back: 'bqc', yr_p_well: 'ck', yr_p_sick: 'kb', yr_p_lost: 'bk', yr_p_fight: 'bk',
};
export const leanOf = (scene: string, i: number): Temper | undefined => LETTER[(LEANS[scene] ?? LEANS[scene.replace(/_[a-z]+$/, '')] ?? '')[i]];
