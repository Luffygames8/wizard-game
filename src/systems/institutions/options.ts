/** Parameter choices for academy, guild and contract actions (UI pickers, bots). Behaviour lives in the other files. */
import { registerActionOptions, find, all, get, type RunState } from '../../core';
import { st } from './state';
import { enrollment, academyView } from './academy';
import { entryFee, serviceList, shopPrice, trainCost } from './guilds';
import { board, contractView } from './contracts';

const here = (s: RunState) => find('location', s.location);
const nice = (x: string) => x.replace(/_/g, ' ');

export function installOptions() {
  // ---------------------------------------------------------------- academy
  registerActionOptions('academy_apply', s => all('academy')
    .filter(a => s.location === a.location || !!here(s)?.services.includes(`academy:${a.id}`))
    .map(a => ({ label: a.name, params: { academy: a.id }, hint: `Tier ${a.tier} ${a.type} · no fee · odds ${academyView(s, a.id).examOdds}` })));
  registerActionOptions('academy_enroll', s => Object.keys(st(s).admitted).filter(id => find('academy', id)).map(id => {
    const a = get('academy', id);
    return { label: a.name, params: { academy: id }, hint: 'A place is held for you' };
  }));
  registerActionOptions('academy_course', s => {
    const e = enrollment(s); const a = e && find('academy', e.id);
    if (!a) return [];
    return a.courses.flatMap(c => {
      const passed = e!.passed.includes(c.id);
      const base = { label: c.name, params: { course: c.id } as { course: string; cheat?: boolean }, hint: `${c.credits} credits${passed ? ' (passed)' : ''}${c.examDc !== undefined ? '' : ' · no exam'}` };
      return c.examDc !== undefined && !passed ? [base, { label: `${c.name} (cheat on the exam)`, params: { course: c.id, cheat: true }, hint: 'Easier exam; getting caught is misconduct' }] : [base];
    });
  });
  registerActionOptions('academy_join_club', s => {
    const e = enrollment(s); const a = e && find('academy', e.id);
    return a ? a.clubs.filter(c => !e!.clubs.includes(c)).map(c => ({ label: nice(c), params: { club: c } })) : [];
  });
  registerActionOptions('academy_leave_club', s => (enrollment(s)?.clubs ?? []).map(c => ({ label: nice(c), params: { club: c } })));

  // ---------------------------------------------------------------- guilds
  registerActionOptions('guild_join', s => all('guild').filter(g => here(s)?.services.includes(`guild:${g.id}`))
    .map(g => ({ label: g.name, params: { guild: g.id }, hint: `Entry fee ${entryFee(s, g)} gold` })));
  registerActionOptions('guild_train', s => serviceList(s).filter(x => x.body.startsWith('trainer:'))
    .map(x => ({ label: `Trainer: ${nice(x.body.slice(8))}`, params: { service: x.id }, hint: `${trainCost(s)} gold${x.minRank > 1 ? ` · rank ${x.minRank}` : ''}` })));
  registerActionOptions('guild_buy', s => serviceList(s).filter(x => x.body.startsWith('shop:') && shopPrice(s, x.body) !== undefined).map(x => {
    const parts = x.body.split(':'); const type = parts.length === 2 ? 'item' : parts[1]; const id = parts.length === 2 ? parts[1] : parts.slice(2).join(':');
    const def = find(type as 'item', id) as { name?: string } | undefined;
    return { label: def?.name ?? nice(id), params: { service: x.id }, hint: `${shopPrice(s, x.body)} gold${x.minRank > 1 ? ` · rank ${x.minRank}` : ''}` };
  }));

  // ---------------------------------------------------------------- contracts
  const contractOpts = (s: RunState) => board(s).map(id => {
    const v = contractView(s, id);
    const using = v.requirements.flatMap(r => r.options.filter(o => o.id === v.assignments[r.id]).map(o => o.label));
    return { label: v.title, params: { contract: id, assignments: v.assignments }, hint: `${using.length ? `using ${using.join(', ')} · ` : ''}${v.pay} gold · ${v.slots} slot${v.slots === 1 ? '' : 's'} · risk ${v.risk} · odds ${v.odds.text}${v.illegal ? ' · illegal' : ''}${v.valid === true ? '' : ` · ${v.valid}`}` };
  });
  registerActionOptions('contract_take', contractOpts);
  registerActionOptions('contract_accept', contractOpts);
}
