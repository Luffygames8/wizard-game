/** The Journal: Pursuits (what the character is working toward) and Knowledge (what the character has learned). Read-only: nothing here changes the game. */
import { useState } from 'react';
import type { RunState } from '../../../core';
import { journalContent } from '../../game/CharSheet';
import { PageFrame, Panel } from '../components';
import { pursuitGroups, type Pursuit } from './pursuits';

const TABS = ['Pursuits', 'Knowledge'] as const;
type Tab = (typeof TABS)[number];
const TAG: Record<Pursuit['status'], string> = { active: 'In progress', done: 'Done', failed: 'Failed' };

function Entry({ p }: { p: Pursuit }) {
  return (
    <li className={`rpg-pursuit ${p.status}`} data-pursuit={p.id}>
      <div className="rpg-pursuit-head"><b>{p.title}</b>{p.status !== 'active' && <span className={`rpg-tag ${p.status === 'failed' ? 'bad' : ''}`}>{TAG[p.status]}</span>}</div>
      {p.lines.map((l, i) => <div key={i} className="small">{l}</div>)}
    </li>
  );
}

export function JournalPage({ s, onBack }: { s: RunState; onBack: () => void }) {
  const [tab, setTab] = useState<Tab>('Pursuits');
  const groups = pursuitGroups(s);
  const step = (d: 'e' | 'w') => setTab(t => TABS[(TABS.indexOf(t) + (d === 'e' ? 1 : TABS.length - 1)) % TABS.length]);
  return (
    <PageFrame title="Journal" icon="journal" onBack={onBack} onSide={step}>
      <div className="rpg-seg" role="tablist" aria-label="Journal sections">
        {TABS.map(t => <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>)}
      </div>
      {tab === 'Pursuits' && (groups.length ? groups.map(g => (
        <Panel key={g.id} title={g.label} icon={g.icon}>
          {g.active.length ? <ul className="rpg-pursuits">{g.active.map(p => <Entry key={p.id} p={p} />)}</ul> : <p className="small muted">Nothing in progress.</p>}
          {g.finished.length > 0 && <details className="rpg-finished"><summary>Finished ({g.finished.length})</summary><ul className="rpg-pursuits">{g.finished.map(p => <Entry key={p.id} p={p} />)}</ul></details>}
        </Panel>
      )) : <Panel><p className="muted" data-testid="no-pursuits">Nothing is under way. Quests, contracts, commissions and studies you take on will be kept here.</p></Panel>)}
      {tab === 'Knowledge' && <Panel>{journalContent(s) ?? <p className="muted">Nothing is written here yet.</p>}</Panel>}
    </PageFrame>
  );
}
