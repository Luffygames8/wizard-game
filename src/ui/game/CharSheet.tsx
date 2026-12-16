/**
 * Character sheet: attributes, progress, spells, martial, alchemy, inventory & gear, beasts, people, institutions,
 * standing (meters, feats, titles) and injuries. Reads system state without creating it (peek), so viewing is side-effect free.
 */
import { useState } from 'react';
import { all, find, attr, getMeter, npcAge, allItems, character, type RunState } from '../../core';
import { LEGEND_CHAINS } from '../../core/save';
import { itemDetail } from '../../systems/trade';
import { smithingJournal } from '../../systems/smithing/blueprints';
import { currentStep, type LoreState } from '../../systems/lore';
import { forecast, isAcademy, peek as peekAcademy, teachingOf, tuition, type BusinessState } from '../../systems/business';
import { believedOf, type PathsState } from '../../systems/paths';
import { merchantsAt } from '../../systems/trade';
import { ATTRS } from '../../data/schemas';
import { progressView } from '../../systems/creation';
import { knownSchools, usableSpells, rankLabel, schoolName } from '../../systems/magic';
import { knownTechniques, level, realmName, styleRank, type MartialState } from '../../systems/martial';
import type { AlchemyState } from '../../systems/alchemy/state';
import type { SmithState } from '../../systems/smithing/state';
import type { BeastsState } from '../../systems/beasts/model';
import { TIER_NAMES, tierOf } from '../../systems/social/tiers';
import { guildView, academyView } from '../../systems/institutions';
import { BOND_UNLOCKS, missingFor } from '../../systems/beasts/bonding';
import type { InstState } from '../../systems/institutions/state';
import { standingView } from '../../systems/standing';
import Sheet, { Bar } from './Sheet';
import { nameOf, nice } from './engine';

const TABS = ['Self', 'Skills', 'Magic', 'Martial', 'Alchemy', 'Gear', 'Items', 'Journals', 'Marks', 'Business', 'Beasts', 'People', 'Orders', 'Standing'] as const;
export type T = (typeof TABS)[number];
/** The journal tab's content (what the hero knows: recipes, patterns, lost spells, tales, ancient knowledge, books). Reused by the Journal page. */
export const journalContent = (s: RunState) => safe(() => body(s, 'Journals'));
/** Any tab's body, for pages that reuse the existing detailed views (the Character screen's More section). */
export const sheetTabBody = (s: RunState, tab: T) => safe(() => body(s, tab));
const peek = <X,>(s: RunState, key: string) => s.sys[key] as X | undefined;
const ATTR_NAMES: Record<string, string> = { might: 'Might', agility: 'Agility', intellect: 'Intellect', willpower: 'Willpower', charisma: 'Charisma', luck: 'Luck' };

function safe<X>(f: () => X): X | undefined { try { return f(); } catch (e) { console.error(e); return undefined; } }
const Empty = ({ text }: { text: string }) => <p className="muted small">{text}</p>;

export default function CharSheet({ s, onClose, initial = 'Self' }: { s: RunState; onClose: () => void; initial?: T }) {
  const [tab, setTab] = useState<T>(initial);
  return (
    <Sheet title={s.hero.name} onClose={onClose}>
      <div className="seg scroll-x">{TABS.map(t => <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>)}</div>
      <div className="stack-s sheet-tab">{safe(() => body(s, tab)) ?? <Empty text="Could not show this page." />}</div>
    </Sheet>
  );
}

function body(s: RunState, tab: T) {
  switch (tab) {
    case 'Self': return <SelfTab s={s} />;
    case 'Skills': {
      const rows = progressView(s);
      return rows.length ? <>{rows.map(r => (
        <div key={r.key} className="card tight">
          <div className="row between"><b>{trackName(r.key, r.systemName)}</b><span className="tag cap">{r.role}</span></div>
          <div className="small">{r.rankName}{r.ready ? <span className="gold-text"> · Breakthrough ready</span> : ''} <span className="muted">(cap {r.capName})</span></div>
          {r.rank < r.top && <Bar cur={r.xp} max={Math.max(1, r.need)} color="#8a6cff" label="XP" />}
        </div>
      ))}</> : <Empty text="No training yet." />;
    }
    case 'Magic': {
      const schools = knownSchools(s);
      const spells = s.sys.magic ? usableSpells(s) : [];
      return <>
        <h3>Schools</h3>
        {schools.length ? schools.map(k => <div key={k.id} className="row between small"><span>{schoolName(k.id)} (tier {k.tier})</span><span>{rankLabel(k.rank)}{k.track.ready ? ', trial ready' : ''}</span></div>) : <Empty text="You know no magic." />}
        <h3>Spells</h3>
        {spells.length ? spells.map(sp => <div key={sp.id} className="card tight"><div className="row between"><b>{sp.name}</b><span className="tag">{sp.cost} mana</span></div><span className="small muted">{schoolName(sp.school)} · {sp.kind}{sp.utility ? ` · ${sp.utility.desc}` : ''}</span></div>) : <Empty text="No spells yet." />}
      </>;
    }
    case 'Martial': {
      const m = peek<MartialState>(s, 'martial');
      if (!m && level(s) <= 0) return <Empty text="No martial training." />;
      const techs = m ? knownTechniques(s) : [];
      return <>
        <div className="small">Martial Level {level(s)}{m ? ` · ${realmName(s)}` : ''}{m?.focus ? ` · focus ${m.focus}` : ''}</div>
        <h3>Styles</h3>
        {m?.styles.length ? m.styles.map(id => <div key={id} className="row between small"><span>{nameOf('martialStyle', id)}</span><span>rank {styleRank(s, id)}</span></div>) : <Empty text="No styles." />}
        <h3>Techniques</h3>
        {techs.length ? techs.map(t => <div key={t.id} className="small"><b>{t.name}</b> <span className="muted">{t.desc}</span></div>) : <Empty text="No techniques." />}
      </>;
    }
    case 'Alchemy': {
      const a = peek<AlchemyState>(s, 'alchemy');
      const ing = Object.entries(a?.ingredients ?? {}).filter(([, q]) => q > 0);
      const pot = Object.entries(a?.potions ?? {}).filter(([, q]) => q > 0);
      return <>
        <h3>Potions</h3>
        {pot.length ? pot.map(([id, q]) => <div key={id} className="small">{nameOf('potion', id)} x{q} <span className="muted">{find('potion', id)?.desc}</span></div>) : <Empty text="No potions." />}
        <h3>Ingredients</h3>
        {ing.length ? <div className="row wrap gap">{ing.map(([id, q]) => <span key={id} className="tag">{nameOf('ingredient', id)} x{q}</span>)}</div> : <Empty text="No ingredients." />}
        <h3>Recipes</h3>
        {a?.recipes.length ? a.recipes.map(id => <div key={id} className="small">{nameOf('recipe', id)}</div>) : <Empty text="No recipes known." />}
        {a?.hints.length ? <p className="small muted">Close to discovering: {a.hints.map(h => nameOf('recipe', h)).join(', ')}</p> : null}
      </>;
    }
    case 'Gear': {
      const sm = peek<SmithState>(s, 'smithing');
      const eq = new Set(Object.values(sm?.equipped ?? {}));
      const mats = Object.entries(sm?.materials ?? {}).filter(([, q]) => q > 0);
      const arts = s.inventory.filter(i => find('item', i.id)?.tags.includes('artifact'));
      return <>
        <h3>Equipment</h3>
        {sm?.gear.length ? sm.gear.map(g => <div key={g.uid} className="card tight"><div className="row between"><b>{g.name}</b>{eq.has(g.uid) && <span className="tag gold-tag">equipped</span>}</div><span className="small muted">{g.grade} {g.kind === 'weapon' ? `${g.type ?? 'weapon'}, attack` : `${g.slot ?? 'armor'}, defense`} {g.power}{g.abilities.length ? ` · ${g.abilities.map(x => nameOf('weaponAbility', x)).join(', ')}` : ''}{g.dormant ? ' · dormant' : ''}</span></div>) : <Empty text="No weapons or armor." />}
        {arts.length > 0 && <><h3>Artifacts</h3>{arts.map(i => <div key={i.id} className="small"><b>{nameOf('item', i.id)}</b> <span className="muted">{find('item', i.id)?.desc}</span></div>)}</>}
        <h3>Pack</h3>
        {s.inventory.filter(i => i.qty > 0).length ? s.inventory.filter(i => i.qty > 0).map(i => <div key={i.id} className="small">{nameOf('item', i.id)} x{i.qty} <span className="muted">{find('item', i.id)?.desc}</span></div>) : <Empty text="Your pack is empty." />}
        {mats.length > 0 && <><h3>Materials</h3><div className="row wrap gap">{mats.map(([id, q]) => <span key={id} className="tag">{nameOf('material', id)} x{q}</span>)}</div></>}
      </>;
    }
    case 'Items': {
      // every item, whichever system holds it; open one for its full detail (unknown properties stay hidden)
      const items = allItems(s);
      return items.length ? <>{items.map(v => (
        <details key={v.ref} className="card tight">
          <summary><b>{v.name}</b>{v.qty > 1 ? ` x${v.qty}` : ''} <span className="small muted">{v.category}{v.unique ? ' · one of a kind' : ''}{v.equipped ? ' · equipped' : ''}</span></summary>
          {itemDetail(s, v.ref).map(d => <div key={d.label} className="small"><span className="muted">{d.label}:</span> {d.value}</div>)}
        </details>
      ))}</> : <Empty text="You carry nothing." />;
    }
    case 'Journals': {
      // journals show exactly what the character knows: never an undiscovered recipe or pattern
      const a = peek<{ recipes: string[] }>(s, 'alchemy');
      const sj = peek<SmithState>(s, 'smithing') ? smithingJournal(s) : undefined;
      const lost = (peek<{ granted: string[] }>(s, 'magic')?.granted ?? []).filter(id => find('spell', id)?.lost);
      const lr = peek<LoreState>(s, 'lore');
      const read = s.inventory.filter(i => s.flags[`studied:${i.id}`]).map(i => i.id);
      return <>
        <h3>Alchemy recipes</h3>
        {a?.recipes.length ? a.recipes.map(id => <div key={id} className="small">{nameOf('recipe', id)}</div>) : <Empty text="No recipes in your journal." />}
        <h3>Smithing patterns</h3>
        {sj && (sj.weapons.length + sj.armor.length) ? [...sj.weapons.map(w => ({ ...w, what: w.type })), ...sj.armor.map(x => ({ ...x, what: x.slot }))].map(x => <div key={x.id} className="small">{x.name} <span className="muted">{x.grade} {x.what}</span></div>) : <Empty text="No patterns in your journal." />}
        <h3>Lost spells</h3>
        {lost.length ? lost.map(id => <div key={id} className="small">{nameOf('spell', id)}</div>) : <Empty text="None recovered." />}
        <h3>Tales and history</h3>
        {lr?.heard.length ? lr.heard.map(id => {
          const tl = find('folktale', id)!; const stp = currentStep(s, id); const fig = tl.figure ? find('historicalFigure', tl.figure) : undefined;
          return <div key={id} className="small"><b>{tl.name}</b>{fig ? ` (${fig.name})` : ''}: {stp ? `next, ${find('location', stp.location)?.name}: ${stp.desc}` : 'finished'}</div>;
        }) : <Empty text="You have heard no tales worth following." />}
        <h3>Ancient knowledge</h3>
        {lr?.knowledge.length ? lr.knowledge.map(id => { const a = find('ancientSystem', id)!; return <div key={id} className="small"><b>{a.name}</b>: {a.desc} <span className="muted">Needs {a.requiresText}.</span></div>; }) : <Empty text="None recovered." />}
        {lr?.combos.map(id => <div key={id} className="small">Technique: <b>{find('ancientCombination', id)?.name}</b></div>)}
        <h3>Books studied</h3>
        {read.length ? read.map(id => <div key={id} className="small">{nameOf('item', id)}</div>) : <Empty text="None yet." />}
      </>;
    }
    case 'Marks': {
      // innate traits (only those known), paths and advanced classes (roadmap §6.8, §6.21)
      const known = character(s).traits.filter(t => !t.hidden);
      const pz = peek<PathsState>(s, 'paths');
      return <>
        {known.length ? known.map(t => { const d = find('innateTrait', t.id); return (
          <div key={t.id} className="card tight"><b>{d?.name ?? t.id}</b> <span className="small muted">tier {d?.tier ?? t.tier} · {t.awakened ? 'awake' : 'asleep'}{believedOf(t) !== 'none' ? ` · believed ${believedOf(t)}` : ''}{t.revealed ? ' (confirmed)' : ''}</span>
            <div className="small">{t.awakened ? d?.awakenText : d?.desc}</div></div>); })
          : <Empty text="Nothing marks you out, as far as you know." />}
        <h3>Paths</h3>
        {pz && Object.keys(pz.paths).length ? Object.entries(pz.paths).map(([id, p]) => { const x = find('path', id)!; return (
          <div key={id} className="small"><b>{x.name}</b> ({x.order}): {p.done ? x.transformation.name : `next, ${x.trials[p.stage].name}`}</div>); }) : <Empty text="You walk no path." />}
        <h3>Advanced classes</h3>
        {pz?.classes.length ? pz.classes.map(id => { const c = find('advancedClass', id)!; return <div key={id} className="small"><b>{c.name}</b>: {c.technique.name}. {c.technique.desc}</div>; }) : <Empty text="None yet." />}
      </>;
    }
    case 'Business': {
      // owned businesses (roadmap §6.18) and who is trading where you stand (§6.17)
      const bz = peek<BusinessState>(s, 'business');
      const here = merchantsAt(s);
      return <>
        {bz?.list.length ? bz.list.map(b => {
          const f = forecast(s, b); const bt = find('businessType', b.type);
          return <div key={b.id} className="card tight">
            <b>{b.name}</b> <span className="small muted">{bt?.name} · {find('location', b.location)?.name}</span>
            <div className="small">Quality {b.quality} · reputation {b.reputation} · {b.price} prices · {f.attended ? 'you are running it' : 'left to itself'}</div>
            <div className="small">This season: about {f.income} gold in, {f.costs} out{b.last ? ` (last season ${b.last.income} in, ${b.last.costs} out)` : ''}</div>
            <div className="small">Staff: {b.staff.length ? b.staff.map(x => `${x.name} (skill ${x.skill})`).join(', ') : 'none'} · improvements: {b.upgrades.length ? b.upgrades.map(u => bt?.upgrades.find(x => x.id === u)?.name).join(', ') : 'none'}</div>
            {isAcademy(b) && (() => { const a = peekAcademy(b); return <>
              <div className="small">Prestige {a.prestige} · {a.students} students ({a.policy} admission) · tuition {tuition(a)} each · {a.graduates} graduated, last class quality {a.gradQuality}/10</div>
              <div className="small">Departments: {a.departments.length ? a.departments.join(', ') : 'none'} · teaching {teachingOf(a).toFixed(1)}/10</div>
              <div className="small">Faculty: {a.faculty.length ? a.faculty.map(f => `${f.name} (${f.dept}; teaching ${f.teaching}, research ${f.research})`).join(', ') : 'none'}</div>
            </>; })()}
          </div>;
        }) : <Empty text="You own no business." />}
        <h3>Merchants here</h3>
        {here.length ? here.map(m => <div key={m.id} className="small"><b>{m.name}</b> <span className="muted">{m.type.replace(/_/g, ' ')}, level {m.level}{m.route ? ', travelling' : ''}</span></div>) : <Empty text="No named merchants trade here this season." />}
      </>;
    }
    case 'Beasts': {
      const b = peek<BeastsState>(s, 'beasts');
      return <>
        {b?.party.length ? b.party.map(x => (
          <div key={x.uid} className="card tight">
            <div className="row between"><b>{x.name}</b><span className="small">{nameOf('beast', x.def)}</span></div>
            <span className="small muted">Bond {x.bond} · loyalty {Math.round(x.loyalty)} · HP {x.stats.hp} ATK {x.stats.atk} DEF {x.stats.def}{x.injured > 0 ? ' · injured' : ''}{x.personality ? ` · ${x.personality}` : ''}{x.origin ? ` · from ${x.origin}` : ''}{x.traits.length ? ` · ${x.traits.join(', ')}` : ''}</span>
            <div className="small muted">{BOND_UNLOCKS[x.bond] ? `Bond ${x.bond}: ${BOND_UNLOCKS[x.bond]}.` : ''}{x.bond < 5 && missingFor(x, x.bond + 1).length ? ` Next bond needs: ${missingFor(x, x.bond + 1).join(', ')}.` : ''}{x.affinities ? ` Affinities: ${Object.entries(x.affinities).sort((a, c) => c[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} ${v}`).join(', ')}.` : ''}</div>
          </div>
        )) : <Empty text="No beasts." />}
        {b?.eggs.length ? <><h3>Eggs</h3>{b.eggs.map(e => <div key={e.uid} className="small">{nameOf('egg', e.def)}: progress {Math.round(e.progress)}</div>)}</> : null}
        <p className="small muted">Beast slots: {s.hero.beastSlots}</p>
      </>;
    }
    case 'People': {
      const rels = Object.entries(s.relations).filter(([id]) => s.npcs[id]).sort((a, b) => b[1].value - a[1].value);
      return rels.length ? <>{rels.slice(0, 60).map(([id, r]) => {
        const n = s.npcs[id];
        return <div key={id} className="row between small person"><span><b>{n.name}</b> <span className="muted">{n.role}, {npcAge(s, n)}{n.location ? `, ${nameOf('location', n.location)}` : ''}{n.alive ? '' : ', dead'}</span></span><span>{TIER_NAMES[tierOf(s, id)]} ({r.value})</span></div>;
      })}</> : <Empty text="You know no one yet." />;
    }
    case 'Orders': {
      const g = guildView(s);
      const inst = peek<InstState>(s, 'institutions');
      const en = inst?.academy;
      const av = en ? academyView(s, en.id) : undefined;
      return <>
        <h3>Guild</h3>
        {g ? <div className="small"><b>{g.name}</b>: {g.rankName} (rank {g.rank}) · dues {g.dues} gold{g.membership.leader ? ' · guild master' : ''}{g.promotion && !g.promotion.ok ? <div className="muted">Next rank: {g.promotion.why}</div> : null}
          <div className="muted">Officials' trust {g.membership.officials ?? 0} · special assignments {g.membership.assignments ?? 0}{g.membership.party?.length ? ` · party: ${g.membership.party.map(id => s.npcs[id]?.name ?? id).join(', ')}` : ''}</div>
          {(inst?.peers ?? []).filter(p => p.guild === g.id && p.rival && s.npcs[p.npc]?.alive).map(p => <div key={p.npc} className="muted">Rival: {s.npcs[p.npc]?.name}, {find('guild', p.guild)?.ranks[p.rank - 1]?.name}</div>)}</div> : <Empty text="No guild." />}
        <h3>Academy</h3>
        {av && en ? <div className="small"><b>{av.name}</b>: {en.credits}/{av.creditsToGraduate} credits · {en.status}{en.clubs.length ? ` · clubs: ${en.clubs.map(nice).join(', ')}` : ''}</div> : <Empty text={inst?.graduated?.length ? `Graduated: ${inst.graduated.map(id => nameOf('academy', id)).join(', ')}` : 'Not enrolled.'} />}
        {en && <div className="small muted">Year {en.year ?? 1}{en.mentor ? ` · mentor ${s.npcs[en.mentor]?.name ?? ''}` : ''}{en.leaveUntil !== undefined && en.leaveUntil > s.clock.turn ? ' · on leave' : ''}</div>}
        {inst?.active && <><h3>Contract</h3><div className="small">{nameOf('contract', inst.active.id)} (due by season {inst.active.deadline + 1})</div></>}
      </>;
    }
    case 'Standing': {
      const v = standingView(s);
      const meters = all('meter').filter(m => m.scope === 'global');
      const keyed = all('meter').filter(m => m.scope === 'keyed');
      return <>
        <h3>Meters</h3>
        {meters.map(m => <div key={m.id} className="row between small"><span>{m.name}</span><span>{m.ladder ? m.ladder[Math.round(getMeter(s, m.id))] ?? Math.round(getMeter(s, m.id)) : Math.round(getMeter(s, m.id))}</span></div>)}
        {keyed.map(m => {
          const rec = s.meters[m.id];
          const ents = rec && typeof rec === 'object' ? Object.entries(rec).filter(([, x]) => x) : [];
          return ents.length ? <div key={m.id} className="small"><b>{m.name}:</b> {ents.map(([k, x]) => `${nameOf(m.keyKind ?? 'region', k.replace(/^[a-z]+:/, ''))} ${Math.round(x)}`).join(', ')}</div> : null;
        })}
        <h3>Titles</h3>
        {v.titles.length ? v.titles.map(t => <div key={t.id} className="small"><b>{t.name}</b></div>) : <Empty text="No titles yet." />}
        {v.nextTitles.filter(t => t.ready).length > 0 && <p className="small gold-text">Ready to claim: {v.nextTitles.filter(t => t.ready).map(t => t.name).join(', ')}</p>}
        <h3>Feats</h3>
        {v.feats.length ? v.feats.map(f => <div key={f.id} className="small">{f.name} <span className="muted">{f.tier}</span></div>) : <Empty text="No feats yet." />}
        <h3>Rank</h3>
        <div className="small">{v.noble.name}{v.noble.obligation ? ` · obligation: ${v.noble.obligation.kind}` : ''}{v.law.fugitive ? ' · fugitive' : ''}</div>
      </>;
    }
  }
}

function SelfTab({ s }: { s: RunState }) {
  const h = s.hero;
  const parts: [string, string | undefined, string][] = [['Class', h.class, 'class'], ['Race', h.race, 'race'], ['Upbringing', h.background, 'background'], ['Family', h.family, 'family'], ['Gift', h.gift, 'gift'], ['Flaw', h.flaw, 'flaw']];
  const lineage = h.lineage ? find('race', h.race)?.lineages?.find(l => l.id === h.lineage)?.name : undefined;
  return <>
    <div className="card tight small">
      {parts.filter(([, id]) => id).map(([k, id, type]) => <div key={k}><span className="muted">{k}:</span> {nameOf(type, id)}{k === 'Race' && lineage ? ` (${lineage})` : ''}</div>)}
      <div><span className="muted">Born in:</span> {nameOf('location', h.birthplace)}</div>
    </div>
    <h3>Attributes</h3>
    {(character(s).statPoints ?? 0) > 0 && <p className="small gold-text">Level {character(s).level}: {character(s).statPoints} stat point{character(s).statPoints === 1 ? '' : 's'} to allocate. Use “Allocate a stat point” in your actions.</p>}
    <div className="stats-grid">{ATTRS.map(a => { const v = attr(s, a); const base = h.attrs[a]; return <div key={a} className="row between small"><span>{ATTR_NAMES[a] ?? a}</span><b>{v}{v !== base ? <span className="muted"> ({base})</span> : null}</b></div>; })}</div>
    <h3>Injuries</h3>
    {s.injuries.length ? s.injuries.map((id, i) => <div key={i} className="small"><b className="bad">{nameOf('injury', id)}</b> <span className="muted">{find('injury', id)?.desc}</span></div>) : <Empty text="None." />}
    <h3>Legendary quests</h3>
    {(() => {
      const legends = all('eventChain').filter(c => LEGEND_CHAINS.includes(c.id) && s.chains[c.id] !== undefined);
      if (!legends.length) return <Empty text="None taken up." />;
      return legends.map(c => {
        const st = s.chains[c.id]; const step = c.steps.find(x => x.id === st);
        return <div key={c.id} className="small"><b>{c.name}</b> <span className="muted">{st === 'done' ? 'Ended.' : st === 'failed' ? 'Failed.' : step?.desc ?? c.desc}</span></div>;
      });
    })()}
  </>;
}

function trackName(key: string, sys: string) {
  if (key.startsWith('school:')) return `${schoolName(key.slice(7))} magic`;
  if (key.startsWith('style:')) return `${nameOf('martialStyle', key.slice(6))} style`;
  if (key.startsWith('faith:')) return `Faith: ${nameOf('deity', key.slice(6))}`;
  return sys;
}
