/**
 * The awakening result (opening test): what happened on the last night of the year, kept for review after the notification has gone. It shows only what is really
 * implemented: when and where you were, who was with you, the ceremony's spectacle (presentation only), and the existing talent tiers marked PROVISIONAL because the
 * reveal rules are still under design. Energy, potential, affinities, supernatural phenomena and social consequences are NOT implemented and are not shown as if they were.
 */
import { TALENT_LEVELS, type RunState } from '../../core';
import { PageFrame, Panel } from './components';
import { awakeningState } from '../../systems/awakening';

const WHERE: Record<string, string> = { plaza: 'in the square', indoors: 'indoors', outdoors: 'out in the town, away from the square', road: 'on the road', away: 'in another place' };
const SPECTACLE = ['a quiet night', 'a bright night', 'a spectacular night'];
const nice = (d: string) => d[0].toUpperCase() + d.slice(1);

export default function AwakeningPage({ s, onBack }: { s: RunState; onBack: () => void }) {
  const st = awakeningState(s); const r = st?.people.hero;
  const name = (id: string) => s.npcs[id]?.name ?? id;
  return (
    <PageFrame title="Awakening" icon="journal" onBack={onBack}>
      {!r ? (
        <Panel title="Not yet"><p>Everyone who turns ten this year awakens on its last night, at midnight, wherever they are. Being at the square at that moment decides who is with you; it never changes what you are.</p></Panel>
      ) : (
        <>
          <Panel title="The last night of the year">
            <p>You awoke {WHERE[r.place.kind] ?? 'somewhere'}{r.place.kind === 'road' && r.place.from ? ` (travelling from ${r.place.from} to ${r.place.to})` : ''}. {r.ceremony === 'attended' ? 'You were at the ceremony.' : r.ceremony === 'transit' ? 'You were on the road, so you missed the ceremony.' : 'You were not at the ceremony.'}</p>
            <p>{r.witnesses.length ? `With you: ${r.witnesses.map(name).join(', ')}.` : 'No one was with you.'}</p>
            <p className="small muted">{SPECTACLE[r.presentation.spectacle] ?? ''}. How grand the night looked is only ceremony: it has no effect on your power.</p>
          </Panel>
          <Panel title="Your talents (provisional)">
            <p className="small muted">Provisional: the talent tiers are the game's existing hidden birth talents, revealed here as they stand today. How an awakening should reveal them is still being designed and may change.</p>
            {r.innate ? <ul className="plain">{Object.entries(r.innate.talent).map(([d, lvl]) => <li key={d}><b>{nice(d)}</b>: {TALENT_LEVELS[lvl] ?? lvl}</li>)}</ul> : <p>Not recorded.</p>}
            <p className="small muted">These are exactly what you were born with. Attending, missing or how splendid the ceremony was could not change them.</p>
          </Panel>
          <Panel title="Not yet in the game"><p className="small muted">Measured energy, an estimate of your potential, elemental affinities, extraordinary phenomena and public recognition are not implemented yet and are not shown.</p></Panel>
        </>
      )}
    </PageFrame>
  );
}
