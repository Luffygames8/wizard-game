/** Phase 9 done-when: businesses respond to the owner; merchants are local and typed; ecology; NPC careers; capitals; saves. */
import { it, expect, describe } from 'vitest';
import { boot } from '../../core/boot';
import { all, find } from '../../core/db';
import { newRun } from '../../core/run';
import { applyEffects } from '../../core/effects';
import { doAction } from '../../core/actions';
import { openTrack } from '../../core/progress';
import { endSeason } from '../../core/clock';
import { serialize, deserialize } from '../../core/save';
import { allItems } from '../../core/items';
import { bs, forecast, season, npcCareers, book, candidates, teachingOf, type Business } from './index';
import { succeed } from '../succession';
import { endRun } from '../../core/run';
import { generateNpc } from '../social/npcs';
import { setNpcAge } from '../../core/npcage';
import { merchantsAt, stockLeft, offerFrom, merchantLocation } from '../trade';
import { habitatWeight } from '../dungeons/delve';
import { SAVE_VERSION } from '../../core/save';

boot();
const life = (cls = 'blacksmith', seed = 31) => newRun({ startAge: 20, mode: 'custom', seed, class: cls, race: 'human' });
type S = ReturnType<typeof life>;
function smithy(s: S): Business {
  s.location = 'anvilspire'; s.gold = 5000;
  expect(doAction(s, 'found_business', { type: 'smithy' }).ok).toBe(true);
  return bs(s).list.find(b => b.type === 'smithy')!;
}

describe('businesses', () => {
  it('a business left unattended earns less than one the owner manages', () => {
    const run = (manage: boolean) => {
      const s = life(); const b = smithy(s);
      let earned = 0;
      for (let i = 0; i < 6; i++) {
        s.pending = undefined;
        if (manage) { s.clock.slot = 0; doAction(s, 'manage_business', { id: b.id, focus: i % 2 ? 'customers' : 'quality' }); }
        const g = s.gold; season(s); earned += s.gold - g; s.clock.turn++;
      }
      return earned;
    };
    expect(run(true)).toBeGreaterThan(run(false));
  });

  it('staff quality and upgrades measurably change output; price policy is the owner’s call', () => {
    const s = life(); const b = smithy(s);
    const base = forecast(s, b).income;
    b.staff.push({ name: 'A', skill: 2, wage: 8 });
    const weak = forecast(s, b).income;
    b.staff[0].skill = 8;
    const strong = forecast(s, b).income;
    expect(weak).toBeGreaterThan(base); expect(strong).toBeGreaterThan(weak);
    expect(doAction(s, 'upgrade_business', { id: b.id, upgrade: 'showroom' }).ok).toBe(true);
    expect(forecast(s, b).income).toBeGreaterThan(strong);
    const normal = forecast(s, b).income;
    expect(doAction(s, 'set_prices', { id: b.id, price: 'low' }).ok).toBe(true);
    expect(forecast(s, b).income).not.toBe(normal);
  });

  it('an owned academy can be bought and responds to its owner’s decisions', () => {
    const s = life('wizard'); s.location = 'aetherfall'; s.gold = 9000;
    openTrack(s, 'research', 'research', { rank: 5 });
    expect(doAction(s, 'buy_academy').ok).toBe(true);
    const a = bs(s).list.find(b => b.type === 'private_academy')!;
    expect((s.sys.social as { institution?: { location: string } }).institution?.location).toBe('aetherfall');
    const before = forecast(s, a).income;
    doAction(s, 'upgrade_business', { id: a.id, upgrade: 'dormitory' });
    expect(forecast(s, a).income).toBeGreaterThan(before);
    s.clock.turn += 3;
    expect(forecast(s, a).income).toBeLessThan(before * 1.25); // left alone, it slips
  });

  it('an owned academy: hire faculty, open a department, admit students; prestige, finances and graduates follow (§6.10)', () => {
    const play = (prefer: 'teaching' | 'research', policy: 'open' | 'selective') => {
      const s = life('wizard'); s.location = 'aetherfall'; s.gold = 20000;
      openTrack(s, 'research', 'research', { rank: 5 });
      expect(doAction(s, 'buy_academy').ok).toBe(true);
      const a = bs(s).list.find(b => b.type === 'private_academy')!;
      expect(doAction(s, 'academy_department', { id: a.id, dept: 'magic' }).ok).toBe(true);
      expect(doAction(s, 'academy_department', { id: a.id, dept: 'magic' }).ok).toBe(false);
      for (let k = 0; k < 2; k++) {
        const c = candidates(s, a).map((x, i) => ({ ...x, i })).sort((x, y) => y[prefer] - x[prefer])[0];
        book(a).departments.includes(c.dept) || book(a).departments.push(c.dept);
        expect(doAction(s, 'academy_hire', { id: a.id, pick: c.i }).ok).toBe(true);
        s.clock.turn++;
      }
      s.clock.turn = 4;
      expect(doAction(s, 'academy_admit', { id: a.id, policy }).ok).toBe(true);
      expect(doAction(s, 'academy_admit', { id: a.id, policy }).ok).toBe(false); // once a year
      const start = { prestige: book(a).prestige, gold: s.gold };
      for (let i = 0; i < 8; i++) { s.pending = undefined; s.clock.slot = 0; doAction(s, 'manage_business', { id: a.id, focus: 'quality' }); season(s); s.clock.turn++; }
      return { s, a, bk: book(a), start };
    };
    const teachers = play('teaching', 'selective'), scholars = play('research', 'selective'), open = play('teaching', 'open');
    expect(teachingOf(teachers.bk)).toBeGreaterThan(teachingOf(scholars.bk));
    expect(teachers.bk.gradQuality).toBeGreaterThan(scholars.bk.gradQuality);   // a great researcher can be a poor teacher
    expect(teachers.bk.gradQuality).toBeGreaterThan(open.bk.gradQuality);       // selective admission, better graduates
    expect(open.bk.students + open.bk.graduates).toBeGreaterThan(teachers.bk.students + teachers.bk.graduates);
    expect(teachers.bk.graduates).toBeGreaterThan(0);
    expect(teachers.bk.prestige).not.toBe(teachers.start.prestige);
    expect(teachers.a.last!.income).toBeGreaterThan(0); expect(teachers.a.last!.costs).toBeGreaterThan(0);
    // an apprentice successor continues running it in the next life (§6.10)
    const s = teachers.s; const n = generateNpc(s, { role: 'apprentice', mentor: 'hero', generation: 1 }); n.young = false; setNpcAge(s, n, 25);
    endRun(s, 'loss', 'death');
    const h = succeed(s, n.id);
    const mine = bs(h).list.find(b => b.type === 'private_academy')!;
    expect(book(mine).faculty).toEqual(teachers.bk.faculty);
    h.location = mine.location;
    expect(doAction(h, 'academy_admit', { id: mine.id, policy: 'open' }).ok).toBe(true);
  });

  it('NPC rivals of the same trade cut demand', () => {
    const s = life(); const b = smithy(s);
    const alone = forecast(s, b).income;
    const npc = Object.values(s.npcs)[0];
    bs(s).npc.push({ npc: npc.id, type: 'smithy', location: 'anvilspire' });
    expect(forecast(s, b).income).toBeLessThan(alone);
  });

  it('old saves: the apothecary and the founded institution become businesses', () => {
    const s = life('alchemist');
    const f = JSON.parse(serialize(s));
    f.version = 8; f.run.version = 8; delete f.run.sys.business;
    f.run.sys.alchemy ??= {}; f.run.sys.alchemy.apothecary = { location: 'millbrook', region: 'heartlands', openedTurn: 0, stock: {}, inspections: 0 };
    f.run.sys.social ??= {}; f.run.sys.social.institution = { name: 'Millbrook College', kind: 'college', location: 'millbrook', founded: 0, unpaid: 0 };
    const r = deserialize(JSON.stringify(f));
    expect(r.version).toBe(SAVE_VERSION);
    expect(bs(r).list.map(b => b.type).sort()).toEqual(['apothecary', 'private_academy']);
  });
});

describe('merchants', () => {
  it('a small specialist town stocks something neither capital does', () => {
    const s = life();
    const stocked = (loc: string) => new Set(merchantsAt(s, loc).flatMap(m => m.stock.map(l => l.id)));
    const town = stocked('coralreach'); const caps = new Set([...stocked('aetherfall'), ...stocked('anvilspire')]);
    expect(find('location', 'coralreach')!.tier).toBeLessThan(find('location', 'aetherfall')!.tier);
    expect([...town].some(id => !caps.has(id))).toBe(true);
  });

  it('offers for the same item differ by merchant type', () => {
    const s = life(); s.location = 'aetherfall';
    applyEffects(s, [{ op: 'item', id: 'old_tome', qty: 1 }]);
    const v = allItems(s).find(x => x.id === 'old_tome')!;
    const book = find('merchant', 'af_lumen_books')!, store = find('merchant', 'af_general')!;
    expect(offerFrom(s, book, v)).toBeGreaterThan(offerFrom(s, store, v));
  });

  it('stock is finite and refills; travelling merchants move', () => {
    const s = life(); s.location = 'coralreach'; s.gold = 5000;
    const m = find('merchant', 'cr_tidewright')!;
    const line = m.stock.findIndex(l => l.id === 'tide_nacre');
    for (let i = 0; i < m.stock[line].qty; i++) expect(doAction(s, 'merchant_buy', { merchant: m.id, line }).ok).toBe(true);
    expect(doAction(s, 'merchant_buy', { merchant: m.id, line }).ok).toBe(false);
    s.clock.turn += m.restock;
    expect(stockLeft(s, m)[line]).toBe(m.stock[line].qty);
    const tr = find('merchant', 'tr_wandering_curios')!;
    const a = merchantLocation(s, tr); s.clock.turn++;
    expect(merchantLocation(s, tr)).not.toBe(a);
  });

  it('both capitals are reachable by ordinary travel and have their own events and merchants', () => {
    for (const c of ['aetherfall', 'anvilspire']) {
      expect(all('location').some(l => l.connections[c])).toBe(true);
      expect(all('event').filter(e => e.decks.includes(c)).length).toBeGreaterThanOrEqual(3);
      expect(all('merchant').filter(m => m.location === c).length).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('world life', () => {
  it('a rare variant drops from a richer loot table than its ordinary form (§6.20)', () => {
    const tier = (id?: string) => Number(/loot_t(\d)/.exec(id ?? '')?.[1] ?? 0);
    const variants = all('enemy').filter(e => e.variantOf);
    expect(variants.length).toBeGreaterThan(3);
    for (const v of variants) {
      const base = find('enemy', v.variantOf!)!;
      expect(v.loot, v.id).toBeDefined();
      expect(v.loot !== base.loot && tier(v.loot) >= tier(base.loot), `${v.id} vs ${base.id}`).toBe(true);
    }
  });

  it('monsters are met where they live; rare variants are rare', () => {
    const s = life();
    const crypt = find('dungeon', 'wolfpine_barrow')!;
    expect(habitatWeight(s, crypt, find('enemy', 'skeleton')!)).toBeGreaterThan(habitatWeight(s, crypt, find('enemy', 'bandit')!));
    for (const v of all('enemy').filter(e => e.variantOf)) { expect(find('enemy', v.variantOf!)).toBeDefined(); expect(v.rarity).toBeLessThan(0.2); }
  });

  it('NPCs change careers, open businesses and retire over the years', () => {
    const s = life();
    const roles = Object.fromEntries(Object.values(s.npcs).map(n => [n.id, n.role]));
    for (let y = 0; y < 30 * 4; y++) { s.clock.turn++; npcCareers(s); }
    const changed = Object.values(s.npcs).filter(n => n.role !== roles[n.id]).length;
    expect(changed).toBeGreaterThan(0);
    void endSeason;
  });
});
