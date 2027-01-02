import { ACADEMIES } from '../../../systems/institutions/admission';
/** The Character screen's compact internal tabs. Everything shown is read from the engine's own state; nothing is invented or hidden-and-revealed here (undiscovered talents and hidden traits stay hidden). */
import { assessmentState, SKILLS } from '../../../systems/assessment';
import { INTEREST_NAMES } from '../../../systems/childhood';
import { useState } from 'react';
import { all, character, find, getMeter, TALENT_LEVELS, type RunState } from '../../../core';
import { progressView } from '../../../systems/creation';
import { knownSchools, usableSpells, rankLabel, schoolName } from '../../../systems/magic';
import { knownTechniques, level as martialLevel, realmName } from '../../../systems/martial';
import { guildView, academyView, openLetters } from '../../../systems/institutions';
import type { InstState } from '../../../systems/institutions/state';
import { standingView } from '../../../systems/standing';
import { bestStanding, kindOf, MILESTONES, oppDef, peek as career, peopleView, STANDING } from '../../../systems/career';
import { believedOf, type PathsState } from '../../../systems/paths';
import { nameOf, nice } from '../../game/engine';
import { interestsView } from '../../../systems/childhood';
import { sheetTabBody, type T as SheetTab } from '../../game/CharSheet';
import { SectionHead } from '../components';

/** The childhood leanings (world: data/story/temper.ts); the marks are plain flags. */
const TEMPERS = ['kind', 'bold', 'careful', 'curious'] as const, TEMPER_AT = 6;

export const TABS = ['Gifts', 'Abilities', 'Learning', 'Standing', 'Conditions', 'More'] as const;
export type DossierTab = (typeof TABS)[number];
const peek = <X,>(s: RunState, key: string) => s.sys[key] as X | undefined;
import { disciplineName, share, toNext } from '../../onboarding/progress';
const Row = ({ k, v, sub }: { k: string; v?: string | number; sub?: string }) => <div className="rpg-kv rpg-dossier-row"><span>{k}{sub && <small>{sub}</small>}</span>{v !== undefined && <b>{v}</b>}</div>;
const Empty = ({ text }: { text: string }) => <p className="rpg-sub">{text}</p>;
const strengthWord = (v: number) => (v >= 80 ? 'Exceptional' : v >= 60 ? 'Strong' : v >= 40 ? 'Steady' : v >= 20 ? 'Faint' : 'Slight');
const modText = (m: { target: string; add?: number; mul?: number }) => `${m.target.replace(/:/g, ' ')} ${m.add !== undefined ? (m.add >= 0 ? `+${m.add}` : m.add) : ''}${m.mul !== undefined ? `×${m.mul}` : ''}`.trim();

function Gifts({ s }: { s: RunState }) {
  const c = character(s); const h = s.hero;
  const known = c.talentKnown.filter(d => c.talent[d] !== undefined);
  const aff = Object.entries(c.affinities).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const traits = c.traits.filter(t => !t.hidden);
  const origin: [string, string | undefined, string][] = [['Upbringing', h.background, 'background'], ['Family', h.family, 'family'], ['Gift', h.gift, 'gift'], ['Flaw', h.flaw, 'flaw']];
  const leans = TEMPERS.flatMap(t => { const n = Number(s.flags[`temper:${t}`] ?? 0); return n > 0 ? [{ t, n }] : []; }).sort((a, b) => b.n - a.n);
  return <>
    {leans.length > 0 && <><SectionHead>Who you are becoming</SectionHead>
      {leans.map(({ t, n }) => <Row key={t} k={nice(t)} v={n >= TEMPER_AT ? 'Shown' : `${n} of ${TEMPER_AT}`} />)}</>}
    <SectionHead>Talents</SectionHead>
    {known.length ? known.map(d => <Row key={d} k={disciplineName(d)} v={TALENT_LEVELS[c.talent[d]] ?? c.talent[d]} />) : <Empty text="You have not yet found where your talents lie." />}
    <SectionHead>Affinities</SectionHead>
    {aff.length ? aff.map(([id, v]) => <Row key={id} k={nice(id).replace(/^./, x => x.toUpperCase())} v={`${strengthWord(v)} (${Math.round(v)})`} />) : <Empty text="No affinity has shown itself." />}
    <SectionHead>Marks and gifts</SectionHead>
    {traits.length ? traits.map(t => { const d = find('innateTrait', t.id); return <div key={t.id} className="rpg-dossier-card"><b>{d?.name ?? t.id}</b><small>tier {d?.tier ?? t.tier} · {t.awakened ? 'awake' : 'asleep'}{believedOf(t) !== 'none' ? ` · believed ${believedOf(t)}` : ''}</small><p>{t.awakened ? d?.awakenText : d?.desc}</p></div>; }) : <Empty text="Nothing marks you out, as far as you know." />}
    {origin.filter(([, id]) => id).map(([k, id, type]) => <Row key={k} k={k} v={nameOf(type, id)} />)}
    <Row k="Born in" v={nameOf('location', h.birthplace)} />
    {s.debt.amount > 0 && <Row k="You owe" v={`${s.debt.amount} gold`} />}
  </>;
}

function Abilities({ s }: { s: RunState }) {
  const rows = progressView(s); const schools = knownSchools(s); const spells = s.sys.magic ? usableSpells(s) : []; const m = peek<{ styles: string[] }>(s, 'martial');
  const techs = m ? knownTechniques(s) : [];
  return <>
    <SectionHead>Disciplines</SectionHead>
    {rows.length ? rows.map(r => <div key={r.key} className="rpg-track">
      <Row k={disciplineName(r.key)} v={r.rankName} sub={toNext(r)} />
      <div className="rpg-track-bar" role="meter" aria-label={`${disciplineName(r.key)} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(share(r) * 100)}><i style={{ width: `${share(r) * 100}%` }} /></div>
    </div>) : <Empty text="No training yet." />}
    {martialLevel(s) > 0 && <Row k="Standing in arms" v={realmName(s)} sub={`martial level ${martialLevel(s)}`} />}
    <SectionHead>Magic</SectionHead>
    {schools.length ? schools.map(k => <Row key={k.id} k={schoolName(k.id)} v={rankLabel(k.rank)} sub={`tier ${k.tier}`} />) : <Empty text="You know no magic." />}
    {spells.map(sp => <div key={sp.id} className="rpg-dossier-card"><b>{sp.name}</b><small>{schoolName(sp.school)} · {sp.cost} mana</small></div>)}
    <SectionHead>Techniques</SectionHead>
    {techs.length ? techs.map(t => <div key={t.id} className="rpg-dossier-card"><b>{t.name}</b><p>{t.desc}</p></div>) : <Empty text="No techniques learned." />}
  </>;
}

function Learning({ s }: { s: RunState }) {
  const c = character(s); const inst = peek<InstState>(s, 'institutions'); const en = inst?.academy; const av = en ? academyView(s, en.id) : undefined;
  const read = s.inventory.filter(i => s.flags[`studied:${i.id}`]);
  const interests = interestsView(s);
  return <>
    {interests.length > 0 && <><SectionHead>Your interests</SectionHead>
      {interests.map(i => <Row key={i.id} k={i.name} v={i.stage} sub={i.focus ? 'your thing' : undefined} />)}</>}
    {!!s.flags['assessment:news'] && <><SectionHead>World Awakening Assessment</SectionHead>
      {!assessmentState(s).results.length && <Row k="Your sitting" v="Not yet sat" />}
      {assessmentState(s).results.map(r => r.published
        ? <Row key={r.turn} k={`Place ${r.place} of ${r.of}`} v={SKILLS.filter(d => r.letters[d]).map(d => `${INTEREST_NAMES[d]} ${r.letters[d]}`).join(', ')} />
        : <Row key={r.turn} k="Sat" v="Awaiting results" />)}</>}
    <SectionHead>Enrolment</SectionHead>
    {av && en ? <Row k={av.name} v={`${en.credits}/${av.creditsToGraduate} credits`} sub={`${en.status}${en.year ? ` · year ${en.year}` : ''}`} /> : <Empty text="Not enrolled anywhere." />}
    <SectionHead>Qualifications</SectionHead>
    {inst?.graduated?.length ? inst.graduated.map(id => {
      const q = inst.qualifications?.find(x => x.academy === id);
      return <Row key={id} k={nameOf('academy', id)} v={q && q.rank !== 'pass' ? `Graduated with ${q.rank}` : 'Graduated'} />;
    }) : <Empty text="No qualifications yet." />}
    {openLetters(s).length > 0 && <><SectionHead>Offers of a place</SectionHead>
      {openLetters(s).map(l => <Row key={l.academy} k={nameOf('academy', l.academy)} v={`${l.until - s.clock.turn} more seasons`} sub="No examination, no charge" />)}</>}
    {Object.keys(inst?.recruiting?.apps ?? {}).length + (inst?.recruiting?.waiting.length ?? 0) + Object.keys(inst?.recruiting?.invited ?? {}).length > 0 && <><SectionHead>Academies</SectionHead>
      {Object.keys(inst!.recruiting!.invited).filter(id => !inst!.recruiting!.apps[id]).map(id => <Row key={id} k={nameOf('academy', id)} v="Has invited you to apply" />)}
      {Object.entries(inst!.recruiting!.apps).map(([id, a]) => <Row key={id} k={nameOf('academy', id)} v={ACADEMIES[id].route === 'open' && a.trial === undefined ? 'Applied: trial not sent' : 'Applied'} sub={`decides in ${ACADEMIES[id].season}`} />)}
      {inst!.recruiting!.waiting.map(w => <Row key={w.academy} k={nameOf('academy', w.academy)} v="Holding a place for you" sub="turn a letter down to take it" />)}</>}
    <SectionHead>Schooling</SectionHead>
    {c.education.length ? c.education.map((e, i) => <Row key={i} k={nice(e.kind)} v={e.result ?? (e.toTurn === undefined ? 'ongoing' : 'done')} sub={nameOf(e.kind === 'academy' ? 'academy' : 'location', e.place)} />) : <Empty text="No formal schooling recorded." />}
    <SectionHead>Books read</SectionHead>
    {read.length ? read.map(i => <Row key={i.id} k={nameOf('item', i.id)} />) : <Empty text="None yet." />}
  </>;
}

const CRAFT_NAMES: Record<string, string> = { smithing: 'Smithing', beasts: 'Handling animals', research: 'Scholarship', magic: 'Magic', martial: 'Arms', alchemy: 'Alchemy', faith: 'Holy work', exploration: 'Wayfinding' };
/** What somebody has shown they can do, the work they hold and what would prove a rank that is waiting. Only for lives that can have any of it. */
function Work({ s }: { s: RunState }) {
  if (!s.flags['opening:life'] || !s.flags['grown:marked']) return null;
  const C = career(s), names = bestStanding(s), people = peopleView(s);
  const waiting = Object.entries((s.sys.progress ?? {}) as Record<string, { ready?: boolean; gate?: string }>).filter(([, t]) => t.ready && t.gate === 'proof');
  return <>
    <SectionHead>Your name at work</SectionHead>
    {names.length ? names.map(n => <Row key={n.craft} k={CRAFT_NAMES[n.craft]} v={STANDING[n.level]} />) : <Empty text="Nobody speaks of your work yet." />}
    {(C?.jobs ?? []).map(j => { const d = oppDef(j.opp); if (!d) return null; const k = kindOf(d); return <Row key={j.opp} k={`For ${s.npcs[j.npc]?.name ?? 'a client'}`}
      v={k === 'commission' ? `${j.pay} gold` : k === 'case' ? `Trust ${Math.max(0, j.trust ?? 0)}/${d.case!.need}` : `${j.found?.length ?? 0} leads`}
      sub={k === 'commission' ? `${d.commission!.grade}${d.commission!.material ? ` ${d.commission!.material}` : ''} ${d.commission!.item === 'armor' ? 'armour' : 'weapon'}${d.commission!.superb ? ', exceptional' : ''}` : k === 'case' ? d.case!.animal : d.inquiry!.question} />; })}
    {(C?.milestones ?? []).map(m => <Row key={m} k={MILESTONES[m] ?? m} />)}
    {people.patron && <Row k={`Patron: ${people.patron.name}`} v={people.patron.paused ? 'nothing just now' : `${people.patron.sum} gold a season`} sub={`${people.patron.paused ? `Paused: ${people.patron.paused}.` : 'First call on your work.'} Part with them from your work actions.`} />}
    {people.rivals.map(r => <Row key={r.craft} k={`Same trade: ${r.name}`} v={r.stand} sub={CRAFT_NAMES[r.craft]} />)}
    {people.contacts.map(c => <Row key={c.name} k={c.name} v={c.how} />)}
    {waiting.map(([key]) => <Row key={key} k={`${disciplineName(key)}: a rank is waiting`} sub="Prove it: work somebody asked for, a contract brought off, an examination or a mentor." />)}
  </>;
}

function Standing({ s }: { s: RunState }) {
  const v = standingView(s); const g = guildView(s); const pz = peek<PathsState>(s, 'paths');
  const metrics = all('meter').filter(m => m.scope === 'global');
  return <>
    <Work s={s} />
    <SectionHead>Affiliations</SectionHead>
    {g ? <Row k={g.name} v={g.rankName} sub={`rank ${g.rank}${g.membership.leader ? ' · guild master' : ''}`} /> : <Empty text="No guild." />}
    <Row k="Station" v={v.noble.name} />{v.law.fugitive && <Row k="Law" v="Fugitive" />}
    <SectionHead>Titles and feats</SectionHead>
    {v.titles.length ? v.titles.map(t => <Row key={t.id} k={t.name} />) : <Empty text="No titles yet." />}
    {v.feats.map(f => <Row key={f.id} k={f.name} v={f.tier} />)}
    <SectionHead>Reputation</SectionHead>
    {metrics.map(m => <Row key={m.id} k={m.name} v={m.ladder ? m.ladder[Math.round(getMeter(s, m.id))] ?? Math.round(getMeter(s, m.id)) : Math.round(getMeter(s, m.id))} />)}
    <SectionHead>Paths</SectionHead>
    {pz && Object.keys(pz.paths).length ? Object.entries(pz.paths).map(([id, p]) => { const x = find('path', id)!; return <Row key={id} k={x.name} v={p.done ? x.transformation.name : `next: ${x.trials[p.stage].name}`} />; }) : <Empty text="You walk no path." />}
    {pz?.classes.map(id => <Row key={id} k={find('advancedClass', id)?.name ?? id} v="Advanced class" />)}
  </>;
}

function Conditions({ s }: { s: RunState }) {
  const h = s.hero; const race = find('race', h.race);
  const sources: { name: string; mods: { target: string; add?: number; mul?: number }[] }[] = [
    { name: race?.name ?? h.race, mods: race?.mods ?? [] },
    ...(h.background ? [{ name: nameOf('background', h.background), mods: find('background', h.background)?.mods ?? [] }] : []),
    ...(h.gift ? [{ name: `Gift: ${nameOf('gift', h.gift)}`, mods: find('gift', h.gift)?.mods ?? [] }] : []),
    ...(h.flaw ? [{ name: `Flaw: ${nameOf('flaw', h.flaw)}`, mods: find('flaw', h.flaw)?.mods ?? [] }] : []),
  ].filter(x => x.mods.length);
  const tox = s.res.toxicity?.cur ?? 0, cor = s.res.corruption?.cur ?? 0;
  return <>
    <SectionHead>Conditions</SectionHead>
    {s.injuries.length ? s.injuries.map((id, i) => <div key={i} className="rpg-dossier-card"><b className="bad">{nameOf('injury', id)}</b><p>{find('injury', id)?.desc}</p></div>) : <Empty text="No injuries." />}
    {tox > 0 && <Row k="Toxicity" v={`${Math.round(tox)}/100`} />}{cor > 0 && <Row k="Corruption" v={`${Math.round(cor)}/100`} />}
    <SectionHead>Lasting modifiers</SectionHead>
    {sources.length ? sources.map(x => <div key={x.name} className="rpg-dossier-card"><b>{x.name}</b><small>{x.mods.map(modText).join(', ')}</small></div>) : <Empty text="None beyond your equipment." />}
  </>;
}

const MORE: { id: SheetTab; label: string }[] = [{ id: 'Beasts', label: 'Beasts' }, { id: 'People', label: 'People' }, { id: 'Business', label: 'Business' }, { id: 'Alchemy', label: 'Alchemy' }, { id: 'Martial', label: 'Martial' }, { id: 'Orders', label: 'Orders' }];
function More({ s }: { s: RunState }) {
  const [sub, setSub] = useState<SheetTab>('Beasts');
  return <>
    <div className="rpg-subtabs" role="tablist">{MORE.map(m => <button key={m.id} role="tab" className={sub === m.id ? 'on' : ''} onClick={() => setSub(m.id)}>{m.label}</button>)}</div>
    <div className="rpg-more">{sheetTabBody(s, sub) ?? <Empty text="Nothing to show." />}</div>
  </>;
}

export function TabBody({ s, tab }: { s: RunState; tab: DossierTab }) {
  switch (tab) {
    case 'Gifts': return <Gifts s={s} />;
    case 'Abilities': return <Abilities s={s} />;
    case 'Learning': return <Learning s={s} />;
    case 'Standing': return <Standing s={s} />;
    case 'Conditions': return <Conditions s={s} />;
    case 'More': return <More s={s} />;
  }
}
