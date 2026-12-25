/** v12 -> v13 (education): v12 saves with academy history, written by the v12 code before the bump (saves/v12edu); nothing earned is lost and the step can be undone. */
import { describe, it, expect, beforeAll } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { boot } from '../boot';
import { deserialize, downgradeV13, serialize, SAVE_VERSION } from '../save';

beforeAll(() => { boot(); });
const DIR = 'src/core/__tests__/saves/v12edu';
const raw = (n: string) => readFileSync(`${DIR}/${n}.json`, 'utf8');
const files = readdirSync(DIR).map(f => f.replace('.json', ''));
const inst = (s: { sys: Record<string, unknown> }) => s.sys.institutions as { academy?: Record<string, unknown>; graduated?: string[]; admitted?: Record<string, number>; qualifications?: unknown[] };

describe('v13', () => {
  it('has fixtures of a graduate, a held admission, a third year and an opening child who has sat the Assessment', () => {
    expect(files.sort()).toEqual(['admitted', 'graduate', 'opening_sat', 'year3']);
    for (const f of files) expect(JSON.parse(raw(f)).version, f).toBe(12);
  });
  it('loads each, keeps every value, and only adds the division and qualifications', () => {
    for (const f of files) {
      const old = JSON.parse(raw(f)).run, s = deserialize(raw(f));
      expect(s.version).toBe(SAVE_VERSION);
      expect([s.gold, s.location, s.rng, s.clock], f).toEqual([old.gold, old.location, old.rng, old.clock]);
      expect(s.flags).toEqual(old.flags); expect(s.hero).toEqual(old.hero);
      expect(s.sys.assessment).toEqual(old.sys.assessment);
      const back = downgradeV13(JSON.parse(serialize(s, 0)));
      expect(back.run, f).toEqual(old); expect(back.version).toBe(12);
      expect(deserialize(JSON.stringify(back))).toEqual(s);
    }
  });
  it('turns a graduation into a qualification with its rank, and marks a running enrolment', () => {
    expect(inst(deserialize(raw('graduate'))).qualifications).toEqual([{ academy: 'royal_arcanum', division: 'academy', rank: 'honours', turn: 0 }]);
    expect(inst(deserialize(raw('year3'))).academy).toMatchObject({ division: 'academy', year: 3, credits: 18, scholarship: 0.75, status: 'probation', strikes: 1 });
    expect(inst(deserialize(raw('admitted'))).admitted).toEqual({ royal_arcanum: 0.5 }); expect(inst(deserialize(raw('admitted'))).qualifications).toBeUndefined();
  });
  it('a v13 save reloads unchanged', () => {
    const s = deserialize(raw('graduate')); expect(deserialize(serialize(s, 0))).toEqual(s);
  });
  it('gives several graduations their recorded ranks, and a graduation with no record a plain pass', () => {
    const f = JSON.parse(raw('graduate'));
    f.run.sys.institutions.graduated = ['royal_arcanum', 'skald_dojo'];
    f.run.hero.char.education = [{ kind: 'academy', place: 'royal_arcanum', fromTurn: 0, toTurn: 4, result: 'graduated with merit' }];
    expect(inst(deserialize(JSON.stringify(f))).qualifications).toEqual([{ academy: 'royal_arcanum', division: 'academy', rank: 'merit', turn: 4 }, { academy: 'skald_dojo', division: 'academy', rank: 'pass' }]);
  });
});
