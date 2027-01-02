/** What there is to do, as far as the hero knows. Read-only: things are started in the world, never from this list. */
import type { RunState } from '../../../core';
import type { Place } from '../places/goTo';
import { walkFor } from './walk';
import { PageFrame, Panel } from '../components';
import { STATE_WORD, ordered, placeName, type Opportunity } from './source';

const AFTER: ReadonlySet<string> = new Set(['waiting', 'done']);

/** `met` are the people the hero has already walked up to. */
export default function OpportunitiesPage({ s, list, onBack, met, onWalk }: { s: RunState; list: Opportunity[]; onBack: () => void; met?: ReadonlySet<string>; onWalk?: (place: Place, until?: number) => void }) {
  const row = (o: Opportunity) => (
    <li key={o.id} className={`rpg-pursuit ${o.state === 'done' ? 'done' : ''}`} data-opportunity={o.id}>
      <div className="rpg-pursuit-head"><b>{o.title}</b><span className="rpg-tag">{STATE_WORD[o.state]}</span></div>
      <div className="small">{o.where}{o.place !== s.location ? `, ${placeName(o.place)}` : ''}{o.person ? ` \u00b7 ${o.person.name}` : ''}</div>
      {o.hint && <div className="small">{o.hint}</div>}
      {o.state === 'locked' && o.requirement && <div className="small rpg-why">{o.requirement}</div>}
      {o.reward && <div className="small muted">For: {o.reward}</div>}
      {(() => {
        // someone who grew up here knows where the townsfolk are to be found; anyone else has to have walked up to them once
        const walk = onWalk ? walkFor(s, o, id => !!met?.has(id)) : undefined;
        if (!walk) return null;
        return 'place' in walk ? <button className="btn rpg-walk" onClick={() => onWalk!(walk.place, walk.until)}>{walk.label}</button> : <div className="small muted">{walk.why}</div>;
      })()}
    </li>
  );
  return (
    <PageFrame title="Opportunities" icon="map" onBack={onBack}>
      <Panel>
        {list.length ? (
          <>
            <ul className="rpg-pursuits">{ordered(list, s.location).filter(o => !AFTER.has(o.state)).map(row)}</ul>
            {/* what cannot be acted on now waits behind one line, so what can is not buried under it */}
            {list.some(o => AFTER.has(o.state)) && (
              <details className="rpg-finished" open={list.every(o => AFTER.has(o.state))}>
                <summary>Later and finished ({list.filter(o => AFTER.has(o.state)).length})</summary>
                <ul className="rpg-pursuits">{ordered(list, s.location).filter(o => AFTER.has(o.state)).map(row)}</ul>
              </details>
            )}
          </>
        ) : <p className="muted">Nothing you know of yet. Talk to people and look around.</p>}
      </Panel>
    </PageFrame>
  );
}
