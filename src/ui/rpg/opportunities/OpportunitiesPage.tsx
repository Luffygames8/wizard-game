/** What there is to do, as far as the hero knows. Read-only: things are started in the world, never from this list. */
import { isOpeningLife, type RunState } from '../../../core';
import { canReach } from '../places/goTo';
import { PageFrame, Panel } from '../components';
import { STATE_WORD, ordered, placeName, rowPerson, type Opportunity } from './source';

/** `met` are the people the hero has already walked up to; for them a row offers the walk. */
export default function OpportunitiesPage({ s, list, onBack, met, onWalk }: { s: RunState; list: Opportunity[]; onBack: () => void; met?: ReadonlySet<string>; onWalk?: (npc: string) => void }) {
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
                {o.state === 'locked' && o.requirement && <div className="small rpg-why">{o.requirement}</div>}
                {o.reward && <div className="small muted">For: {o.reward}</div>}
                {(() => {
                  const who = rowPerson(s, o);
                  // someone who grew up here knows where the townsfolk are to be found; anyone else has to have walked up to them once
                  if (!onWalk || !who || !(met?.has(who.id) || isOpeningLife(s)) || o.place !== s.location || (o.state !== 'open' && o.state !== 'active')) return null;
                  return canReach(s, who.id) ? <button className="btn rpg-walk" onClick={() => onWalk(who.id)}>Walk to {who.name}</button>
                    : <div className="small muted">{who.name} is not about at this hour.</div>;
                })()}
              </li>
            ))}
          </ul>
        ) : <p className="muted">Nothing you know of yet. Talk to people and look around.</p>}
      </Panel>
    </PageFrame>
  );
}
