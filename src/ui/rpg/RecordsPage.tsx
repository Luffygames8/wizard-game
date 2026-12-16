/**
 * Records: the Activity Log (recent meaningful outcomes, newest first, with category filters) and a Chronicle placeholder. The engine's own
 * log is a diagnostic and is not shown here (it appears only in test mode). Reads `activityView`, never writes.
 */
import { useState } from 'react';
import { activityView, type ActivityKind, type RunState } from '../../core';
import { PageFrame, Panel, PixIcon } from './components';

export const KIND_ICON: Record<ActivityKind, string> = { battle: 'sword', trade: 'coin', item: 'sack', training: 'star', skill: 'star', ability: 'book', education: 'scroll', craft: 'tool', discovery: 'map', quest: 'journal', relation: 'character', condition: 'potion', world: 'records', story: 'journal' };
const FILTERS: { id: string; label: string; icon: string; kinds?: ActivityKind[] }[] = [
  { id: 'all', label: 'All', icon: 'records' },
  { id: 'battle', label: 'Battles', icon: 'sword', kinds: ['battle'] },
  { id: 'trade', label: 'Trade and items', icon: 'coin', kinds: ['trade', 'item'] },
  { id: 'growth', label: 'Growth', icon: 'star', kinds: ['training', 'skill', 'ability', 'education'] },
  { id: 'craft', label: 'Craft', icon: 'tool', kinds: ['craft'] },
  { id: 'disc', label: 'Discoveries and quests', icon: 'map', kinds: ['discovery', 'quest'] },
  { id: 'people', label: 'People', icon: 'character', kinds: ['relation', 'condition'] },
  { id: 'world', label: 'World and story', icon: 'journal', kinds: ['world', 'story'] },
];

export default function RecordsPage({ s, onBack }: { s: RunState; onBack: () => void }) {
  const [tab, setTab] = useState<'activity' | 'chronicle'>('activity');
  const [filter, setFilter] = useState('all');
  const f = FILTERS.find(x => x.id === filter)!;
  const rows = activityView(s, { kinds: f.kinds });
  const dev = typeof location !== 'undefined' && new URLSearchParams(location.search).get('test') === '1';
  let lastDate = '';
  return (
    <PageFrame title="Records" icon="records" onBack={onBack}>
      <div className="rpg-subtabs rpg-rec-tabs" role="tablist">
        <button role="tab" className={tab === 'activity' ? 'on' : ''} aria-selected={tab === 'activity'} onClick={() => setTab('activity')}>Activity</button>
        <button role="tab" className={tab === 'chronicle' ? 'on' : ''} aria-selected={tab === 'chronicle'} onClick={() => setTab('chronicle')}>Chronicle</button>
      </div>
      {tab === 'activity' ? (
        <>
          <div className="rpg-chips" role="group" aria-label="Filter">
            {FILTERS.map(x => <button key={x.id} className={`rpg-chip ${filter === x.id ? 'on' : ''}`} aria-pressed={filter === x.id} onClick={() => setFilter(x.id)}><PixIcon name={x.icon} size={24} /><span>{x.label}</span></button>)}
          </div>
          <section className="rpg-activity" aria-label="Activity">
            {rows.length === 0 && <p className="rpg-sub rpg-empty">{filter === 'all' ? 'Nothing noteworthy has happened yet. Battles, trades, lessons and discoveries will be recorded here.' : 'Nothing of this kind yet.'}</p>}
            {rows.map(e => {
              const head = e.date !== lastDate ? e.date : ''; lastDate = e.date;
              return (
                <div key={e.s}>
                  {head && <h3 className="rpg-act-date">{head}</h3>}
                  <div className={`rpg-act ${e.tone ?? ''} ${e.i === 2 ? 'major' : ''}`}>
                    <PixIcon name={KIND_ICON[e.k]} size={24} />
                    <span className="rpg-act-text">{e.x}{e.n && e.n > 1 && !/×/.test(e.x) ? <b> ×{e.n}</b> : null}</span>
                  </div>
                </div>
              );
            })}
          </section>
          {dev && <details className="rpg-devlog"><summary>Engine log (diagnostic, test mode only)</summary><ul className="log">{s.log.slice(0, 40).map((l, i) => <li key={i}>{l.text}</li>)}</ul></details>}
        </>
      ) : (
        <Panel title="Chronicle"><p className="rpg-sub">The great deeds of this life and the lives before it will be kept here. It is separate from the Activity Log and arrives with the accomplishment redesign.</p></Panel>
      )}
    </PageFrame>
  );
}
