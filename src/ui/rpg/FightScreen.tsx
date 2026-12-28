/** The command fight: what to take in, then one choice a round, then what came of it. It only shows the view and returns a command. */
import { useEffect, useRef, useState } from 'react';
import type { Command } from '../../core/commands';
import type { FightView, Offer, PrepareView } from '../../systems/combat/command/fight';
import type { LastFight } from '../../systems/combat/resolve';
import { pushInputHandler, type PadKey } from './input';
import './fight.css';

export type View = PrepareView | FightView;
export interface Row { id: string; label: string; sub?: string; off?: boolean; on?: boolean; run: () => void }

/** The pad and keys move through the rows on screen; a tap does the same thing directly. */
function usePad(rows: Row[], back: () => void) {
  const [index, setIndex] = useState(0);
  const ref = useRef({ rows, index, back }); ref.current = { rows, index, back };
  useEffect(() => { (document.activeElement as HTMLElement | null)?.blur?.(); }, []);
  useEffect(() => pushInputHandler((k: PadKey) => {
    const { rows: r, index: i, back: b } = ref.current;
    if (k === 'n' || k === 'w') setIndex((i + r.length - 1) % r.length);
    else if (k === 's' || k === 'e') setIndex((i + 1) % r.length);
    else if (k === 'b') b();
    else if (k === 'a' && r[i] && !r[i].off) r[i].run();
  }), []);
  return [Math.min(index, rows.length - 1), setIndex] as const;
}
const Buttons = ({ rows, at, cls = '' }: { rows: Row[]; at: number; cls?: string }) => (
  <div className={`fight-rows ${cls}`}>
    {rows.map((r, i) => (
      <button key={r.id} data-row={r.id} className={`fight-btn${i === at ? ' padsel' : ''}${r.on ? ' on' : ''}`} aria-disabled={r.off || undefined} aria-pressed={r.on} onClick={() => { if (!r.off) r.run(); }}>
        <b>{r.label}</b>{r.sub && <span className="small">{r.sub}</span>}
      </button>
    ))}
  </div>
);
const Meter = ({ label, hp, max, shield }: { label: string; hp: number; max: number; shield?: number }) => (
  <div className="fight-meter">
    <span>{label}</span>
    <div className="fight-bar" role="meter" aria-label={`${label} health`} aria-valuenow={hp} aria-valuemin={0} aria-valuemax={max}><i style={{ width: `${Math.max(0, Math.min(100, (100 * hp) / Math.max(1, max)))}%` }} /></div>
    <span>{Math.ceil(hp)}/{Math.round(max)}{shield ? ` +${shield}` : ''}</span>
  </div>
);
const tags = (list: string[]) => list.map(t => <span key={t} className="tag">{t}</span>);

export function PrepareScreen({ view, send }: { view: PrepareView; send: (c: Command) => void }) {
  const [chosen, setChosen] = useState<string[]>(view.chosen);
  const toggle = (id: string) => setChosen(c => (c.includes(id) ? c.filter(x => x !== id) : c.length < view.max ? [...c, id] : c));
  const [passives, setPassives] = useState<string[]>(view.passives.filter(p => p.on).map(p => p.id));
  const room = (slot: string) => passives.filter(id => view.passives.find(p => p.id === id)!.slot === slot).length < view.slots[slot as 'learned' | 'advanced'];
  const [touched, setTouched] = useState(false);
  const rows: Row[] = [
    { id: 'go', label: 'Fight', sub: `${chosen.length} of ${view.max} prepared`, run: () => send({ t: 'prepare', ids: chosen, ...(touched ? { passives } : {}) }) },
    { id: 'auto', label: 'Finish automatically', sub: 'Same rules and costs, chosen for you', run: () => send({ t: 'auto' }) },
    ...view.known.map(k => ({ id: k.id, label: k.name, sub: k.why ?? [k.cost, k.desc].filter(Boolean).join(' · '), off: !!k.why || (!chosen.includes(k.id) && chosen.length >= view.max), on: chosen.includes(k.id), run: () => toggle(k.id) })),
    ...view.passives.map(p => ({ id: `passive:${p.id}`, label: `Passive: ${p.name}`, sub: p.desc, on: passives.includes(p.id), off: !passives.includes(p.id) && !room(p.slot), run: () => { setTouched(true); setPassives(c => (c.includes(p.id) ? c.filter(x => x !== p.id) : [...c, p.id])); } })),
  ];
  const [at] = usePad(rows, () => {});
  return (
    <div className="rpg fight" role="dialog" aria-modal="true" aria-label="Prepare for a fight">
      <header className="fight-head">
        <b>{view.enemy.name}</b><span className="small">level {view.enemy.level}</span>
        <p className="small">{view.enemy.desc}</p>
        {view.enemy.observed.length > 0 && <p className="small">Seen before: {view.enemy.observed.join(', ')}.</p>}
        <p className="small">{view.deadly ? 'This is to the death.' : view.training ? 'A bout under watch: no one dies.' : 'You may lose, but not your life.'} Basic Strike and Guard are always with you.</p>
        {view.risks.map(r => <p key={r} className="small">{r}</p>)}
      </header>
      <Buttons rows={rows} at={at} cls="fight-scroll" />
    </div>
  );
}

export function RoundScreen({ view, send }: { view: FightView; send: (c: Command) => void }) {
  const [menu, setMenu] = useState<'ability' | 'more'>();
  const offer = (o: Offer): Row => ({ id: o.key, label: o.name, sub: o.why ?? [o.cost, o.desc].filter(Boolean).join(' · '), off: !!o.why, run: () => { setMenu(undefined); send(o.cmd); } });
  const of = (g: Offer['group']) => view.offers.filter(o => o.group === g);
  const attack = of('attack')[0], guard = of('guard')[0];
  const rows: Row[] = menu
    ? [{ id: 'back', label: 'Back', run: () => setMenu(undefined) }, ...of(menu).map(offer)]
    : [
      { id: 'attack', label: attack?.cmd.t === 'wait' ? 'Recover' : 'Attack', sub: attack?.cmd.t === 'wait' ? 'Staggered' : undefined, off: !attack, run: () => send(attack.cmd) },
      { id: 'abilities', label: 'Abilities', off: !of('ability').length, run: () => setMenu('ability') },
      { id: 'guard', label: 'Guard', off: !guard, run: () => send(guard.cmd) },
      { id: 'more', label: 'More', run: () => setMenu('more') },
    ];
  const [at, setAt] = usePad(rows, () => setMenu(undefined));
  useEffect(() => { setAt(0); }, [menu, setAt]);
  const f = view.foe, h = view.hero;
  return (
    <div className="rpg fight" role="dialog" aria-modal="true" aria-label={`Fight with ${f.name}`}>
      <header className="fight-head">
        <Meter label={f.name} hp={f.hp} max={f.max} />
        <div className="row gap wrap">{tags(f.status)}{f.weak?.length ? <span className="small">Weak to {f.weak.join(', ')}</span> : null}{f.resist?.length ? <span className="small">Resists {f.resist.join(', ')}</span> : null}</div>
        {!!f.habits?.length && <p className="small">Known habits: {f.habits.join(', ')}</p>}
        {f.cue && <p className="fight-cue" role="alert">{f.cue}</p>}
      </header>
      <div className="fight-log" aria-live="polite">
        {view.log.map((l, i) => <p key={`${view.round}-${i}`}>{l}</p>)}
      </div>
      <div className="fight-foot">
        <Meter label={`You${h.exposed ? '' : ' (back)'}`} hp={h.hp} max={h.max} shield={h.shield} />
        {view.beast && <Meter label={`${view.beast.name}${view.beast.exposed ? ' (front)' : ''}`} hp={view.beast.hp} max={view.beast.max} />}
        <div className="row gap wrap small">
          {h.mana > 0 && <span>Mana {h.mana}</span>}{h.vigor > 0 && <span>Vigor {h.vigor}</span>}
          {tags(h.status)}{view.field.map(x => <span key={x} className="tag">{x} field</span>)}
          <span>Round {view.round}</span>
        </div>
        <Buttons rows={rows} at={at} cls={menu ? 'fight-scroll fight-menu' : 'fight-four'} />
      </div>
    </div>
  );
}

export function FightReport({ fights, onClose }: { fights: LastFight[]; onClose: () => void }) {
  const rows: Row[] = [{ id: 'continue', label: 'Continue', run: onClose }];
  const [at] = usePad(rows, onClose);
  return (
    <div className="rpg fight" role="dialog" aria-modal="true" aria-label="How the fight ended">
      <div className="fight-log fight-scroll">
        {fights.map((f, i) => (
          <section key={i}>
            <h3>{f.outcome === 'won' ? `You defeated ${f.enemyName}` : f.outcome === 'fled' ? `You got away from ${f.enemyName}` : f.died ? `${f.enemyName} killed you` : `${f.enemyName} beat you`}</h3>
            <p className="small">{f.rounds} round{f.rounds === 1 ? '' : 's'} · health {Math.round(f.healthBefore)} → {Math.round(f.healthAfter)}{f.injury ? ' · you carry a lasting wound' : ''}</p>
            {f.companions?.map((l, j) => <p key={`c${j}`} className="fight-cue">{l}</p>)}
            {f.log.slice(-10).map((l, j) => <p key={j} className="small">{l}</p>)}
          </section>
        ))}
      </div>
      <Buttons rows={rows} at={at} />
    </div>
  );
}
