/** S13: the Academy page. Plan and resume the term, spend a break, and look in on your year and your room. The engine checks and runs everything. */
import { useState } from 'react';
import type { RunState } from '../../core';
import { campusView, BREAK_ACTIVITIES } from '../../systems/institutions';
import { MenuList, PageFrame, Panel, type MenuEntry } from './components';

const SEASONS = ['First term', 'Second term', 'Third term', 'Break'];
const TABS = [['term', 'Term'], ['year', 'Your year'], ['room', 'Your room']] as const;

export default function CampusPage({ s, onBack, onAct }: { s: RunState; onBack: () => void; onAct: (action: string, params?: unknown) => void }) {
  const v = campusView(s);
  const [tab, setTab] = useState<(typeof TABS)[number][0]>(v?.studying ? 'term' : 'year');
  const [picked, setPicked] = useState<string[]>([]);
  const [pursuit, setPursuit] = useState(0);
  const [index, setIndex] = useState(0);
  if (!v) return <PageFrame title="Academy" icon="journal" onBack={onBack}><Panel title="Academy"><p>You are not a student.</p></Panel></PageFrame>;
  const chosen = picked.filter(p => v.open.some(o => o.id === p));
  const list = (items: MenuEntry[], choose: (id: string) => void) => <MenuList items={items} index={index} onIndex={setIndex} onChoose={e => { if (!e.disabled) choose(e.id); }} iconPx={24} />;
  const toggle = (id: string) => setPicked(chosen.includes(id) ? chosen.filter(x => x !== id) : [...chosen, id].slice(-v.wanted));
  const ready = chosen.length === v.wanted;

  const term = () => {
    if (!v.studying) return <p>Your studies are over.</p>;
    if (v.leave) return <p>You are on leave.</p>;
    if (v.away) return <p>You are away from the academy. Travel back to go on.</p>;
    if (!v.inTerm) {
      return v.onBreak
        ? <><p>The break. Go home from the menu, or stay on here.</p>{list(BREAK_ACTIVITIES.map(([id, label, hint]) => ({ id, label, hint })), id => onAct('campus_break', { activity: id }))}</>
        : <p>The break is nearly over. End the season from your actions.</p>;
    }
    if (v.running) return <><p>Courses: {v.running.courses.join(', ')}.</p>{list([{ id: 'go', label: 'Go on with the term' }], () => onAct('campus_term', {}))}</>;
    if (v.late) return <><p>This term is too far gone to begin.</p>{list([{ id: 'settle', label: 'Settle in until next term' }], () => onAct('campus_settle'))}</>;
    const p = v.pursuits[pursuit % v.pursuits.length];
    return <>
      <p className="small muted">{v.wanted === 0 ? 'No course is open this term.' : `Choose ${v.wanted === 1 ? 'a course' : 'two courses'} and one other thing. The term stops whenever something needs you.`}{v.resits.length ? ` To be resat: ${v.resits.join(', ')}.` : ''}</p>
      {list([
        ...v.open.map(o => ({ id: o.id, label: o.name, hint: o.desc, meta: chosen.includes(o.id) ? '✓ chosen' : `${o.credits} cr` })),
        { id: 'pursuit', label: `Otherwise: ${p.name}`, hint: `${p.desc} Tap to change.` },
        { id: 'live', label: 'Live the term', disabled: !ready, why: 'Choose your courses first.' },
      ], id => {
        if (id === 'pursuit') setPursuit(x => (x + 1) % v.pursuits.length);
        else if (id === 'live') { onAct('campus_term', { courses: chosen, pursuit: p.id }); setPicked([]); }
        else toggle(id);
      })}
    </>;
  };

  return (
    <PageFrame title="Academy" icon="journal" onBack={onBack}>
      <Panel title={v.name}>
        {v.studying && <p className="small">Year {v.year}, {SEASONS[v.season]?.toLowerCase()} · {v.pathName} · {v.credits}/{v.need} credits{v.gate !== undefined ? ` (this year asks ${v.gate})` : ''}</p>}
        {v.studying && v.short && <p className="small muted" data-testid="campus-short">Before next year: {v.short}.</p>}
        <div className="row wrap gap" role="tablist">
          {TABS.map(([id, label]) => <button key={id} role="tab" aria-selected={tab === id} className={`rpg-btn ${tab === id ? 'rpg-btn-primary' : 'rpg-btn-plain'}`} onClick={() => { setTab(id); setIndex(0); }}>{label}</button>)}
        </div>
      </Panel>
      {tab === 'term' && <>
        <Panel title="The term">{term()}</Panel>
        {v.studying && <Panel title="Your path">{list(v.paths.map(p => ({ id: p.id, label: p.name, hint: p.desc, disabled: !!p.why, why: p.why })), id => onAct('campus_change_path', { path: id }))}</Panel>}
      </>}
      {tab === 'year' && <Panel title="Your year">
        {v.people.length === 0 ? <p>You have not met them yet.</p> : v.people.map(p => <div key={p.id} className="stack-s"><p><b>{p.name}</b> · {p.gone ? 'Gone' : p.standing}</p><p className="small muted">{p.about}{p.line ? ` ${p.line}` : ''}</p>
          {p.write !== undefined && <button className="rpg-btn rpg-btn-plain" disabled={p.write !== true} onClick={() => onAct('alumni_write', { slot: p.slot })}>{p.write === true ? `Write to ${p.name.split(' ')[0]}` : p.write}</button>}</div>)}
      </Panel>}
      {tab === 'room' && <>
        <Panel title="Kept things">{v.keepsakes.length === 0 ? <p>The shelf is bare.</p> : v.keepsakes.map(k => <div key={k.id}><p><b>{k.name}</b></p><p className="small muted">{k.text}</p></div>)}</Panel>
        <Panel title="What you can do">{v.crafts.length === 0 ? <p>Nothing you could name yet.</p> : v.crafts.map(c => <div key={c.id}><p><b>{c.name}</b></p><p className="small muted">{c.desc}</p></div>)}</Panel>
      </>}
    </PageFrame>
  );
}
