/** What there is to do, as far as the hero knows. Read-only: things are started in the world, never from this list. */
import type { RunState } from '../../../core';
import { PageFrame, Panel } from '../components';
import { STATE_WORD, ordered, placeName, type Opportunity } from './source';

export default function OpportunitiesPage({ s, list, onBack }: { s: RunState; list: Opportunity[]; onBack: () => void }) {
  return (
    <PageFrame title="Opportunities" icon="map" onBack={onBack}>
      <Panel>
        {list.length ? (
          <ul className="rpg-pursuits">
            {ordered(list, s.location).map(o => (
              <li key={o.id} className={`rpg-pursuit ${o.state === 'done' ? 'done' : ''}`} data-opportunity={o.id}>
                <div className="rpg-pursuit-head"><b>{o.title}</b><span className="rpg-tag">{STATE_WORD[o.state]}</span></div>
                <div className="small">{o.where}{o.place !== s.location ? `, ${placeName(o.place)}` : ''}{o.person ? ` \u00b7 ${o.person.name}` : ''}</div>
                {o.hint && <div className="small">{o.hint}</div>}
                {o.state === 'locked' && o.requirement && <div className="small rpg-why">Needs {o.requirement}</div>}
                {o.reward && <div className="small muted">For: {o.reward}</div>}
              </li>
            ))}
          </ul>
        ) : <p className="muted">Nothing you know of yet. Talk to people and look around.</p>}
      </Panel>
    </PageFrame>
  );
}
