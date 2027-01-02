/** Event cards, dungeon rooms and the end-of-delve report, all drawn by the shared DialogueBox. */
import { get, find, choiceViews, canDecline, type RunState, type ChoiceView } from '../../core';
import { roomView, ds, type RoomChoiceView } from '../../systems/dungeons';
import { tierOf, TIER_NAMES } from '../../systems/social/tiers';
import { costText } from './engine';
import { DialogueBox, type DialogueRow } from '../rpg/dialogue/DialogueBox';
import { stakes } from '../onboarding/stakes';
import { shown } from '../rpg/shown';

/** kinds that are filing labels, not something to tell a player */
const PLAIN = new Set<string>(['npc', 'class', 'social']);

type Odds = NonNullable<ChoiceView['odds']>;
const oddsWord = (o?: Odds) => (o ? (o.mode === 'exact' ? o.text : o.band) : undefined);

/** An ordinary event: a named character speaking (portrait slot, bond tier) or plain narration, then the choices. */
function Dialogue({ s, changed, onChoose, onClose, onDecline }: { s: RunState; changed?: string[]; onChoose: (index: number) => void; onClose: () => void; onDecline: () => void }) {
  const ev = get('event', s.pending!.id);
  const npc = s.pending!.npc ? s.npcs[s.pending!.npc] : undefined;
  const r = s.pending!.result;
  const cs = r ? [] : choiceViews(s);
  // never stuck: with a result there is Continue; with nothing the hero can do right now there is always a way to leave
  const stuck = !r && canDecline(s);
  type Act = { kind: 'choose'; index: number } | { kind: 'close' } | { kind: 'leave' };
  const rows: DialogueRow<Act>[] = r
    ? [{ id: 'continue', label: 'Continue', data: { kind: 'close' } }]
    : [...cs.map(c => {
      const cost = costText(c.cost);
      return { id: String(c.index), label: c.text, meta: oddsWord(c.odds), hint: [cost && `Cost: ${cost}`, c.hint].filter(Boolean).join(' · ') || undefined, disabled: !c.enabled, why: c.why, data: { kind: 'choose', index: c.index } as Act };
    }), ...(stuck ? [{ id: 'leave', label: cs.length ? 'Leave it for now' : 'Continue', data: { kind: 'leave' } as Act }] : [])];
  return (
    <DialogueBox<Act>
      kind={npc ? 'dialogue' : 'event'} title={npc ? shown(s, npc.name) : ev.title} tag={npc ? (s.flags['opening:life'] && npc.young && npc.role !== 'child' ? 'classmate' : npc.role) : ev.decks.includes('opening:story') || PLAIN.has(ev.kind) ? undefined : ev.kind}
      portrait={npc ? { name: npc.name } : undefined}
      subtitle={npc ? ev.title : undefined}
      bond={npc && s.relations[npc.id] ? TIER_NAMES[tierOf(s, npc.id)] : undefined}
      text={[ev.text]} warn={r ? undefined : stakes(ev.id)} changed={changed?.map(l => shown(s, l))} result={r && { ...r, notes: r.notes.map(n => shown(s, n)) }} rows={rows} rowsKey={r ? 'result' : stuck ? 'stuck' : 'choices'}
      onPick={row => { const a = row.data!; if (a.kind === 'leave') onDecline(); else if (a.kind === 'close') onClose(); else onChoose(a.index); }} />
  );
}

/** Returns null when there is nothing to show. */
export default function EventModal({ s, changed, onChoose, onClose, onDecline, onRoom, onRoomClose, onReport }: {
  s: RunState;
  changed?: string[];
  onChoose: (index: number) => void; onClose: () => void; onDecline: () => void;
  onRoom: (key: number | string) => void; onRoomClose: () => void; onReport: () => void;
}) {
  if (s.status !== 'active') return null;
  if (s.pending) return <Dialogue s={s} changed={changed} onChoose={onChoose} onClose={onClose} onDecline={onDecline} />;
  const room = s.sys.dungeons ? roomView(s) : undefined;
  if (room) {
    const d = ds(s).delve;
    const where = `${find('dungeon', d?.dungeon)?.name ?? 'The delve'} · floor ${room.floor}/${room.floors}${room.enemy ? ` · ${room.enemy.name} (level ${room.enemy.level})` : ''}`;
    const rows: DialogueRow<{ key?: number | string }>[] = room.result
      ? [{ id: 'continue', label: 'Continue', data: {} }]
      : room.choices.map((c: RoomChoiceView) => {
        const cost = costText(c.cost);
        return { id: String(c.key), label: c.text, meta: oddsWord(c.odds), hint: [c.badge, cost && `Cost: ${cost}`, c.hint].filter(Boolean).join(' · ') || undefined, disabled: !c.enabled, why: c.why, data: { key: c.key } };
      });
    return (
      <DialogueBox<{ key?: number | string }>
        kind={room.enemy ? 'combat' : 'event'} title={room.title} tag={room.kind} subtitle={where}
        text={[room.text]} aside={[...(room.upkeep.length ? [room.upkeep.join(', ')] : []), ...(room.requirement ? [`Needs: ${room.requirement.label}`] : [])]}
        result={room.result} rows={rows} rowsKey={room.result ? 'result' : `room:${room.id}`}
        onPick={row => (row.data?.key === undefined ? onRoomClose() : onRoom(row.data.key))} />
    );
  }
  const rep = s.sys.dungeons ? ds(s).report : undefined;
  if (rep) {
    return (
      <DialogueBox kind="report" title={`${find('dungeon', rep.dungeon)?.name ?? 'The delve'} is behind you`}
        banner={rep.firstClear ? { text: 'First clear' } : undefined}
        text={[rep.text, `Banked ${rep.banked.gold} gold and ${rep.banked.bundles} finds${rep.lost.gold || rep.lost.bundles ? `; lost ${rep.lost.gold} gold and ${rep.lost.bundles} finds` : ''}. Deepest floor: ${rep.floorReached}.`]}
        rows={[{ id: 'continue', label: 'Continue' }]} onPick={() => onReport()} />
    );
  }
  return null;
}

/** The "Victory secured" prompt: a major accomplishment, answered with one of two choices. */
export function VictoryCard({ text, onEnd, onContinue }: { text: string; onEnd: () => void; onContinue: () => void }) {
  return (
    <DialogueBox kind="accomplishment" title="Victory secured" banner={{ text: 'Victory secured', tier: 'crit' }}
      text={[text, 'The victory is yours whatever happens next. End the story here, or live on and keep writing it: Legacy is awarded once, when this life truly ends.']}
      rows={[{ id: 'end', label: 'End my story here', data: 'end' }, { id: 'live', label: 'Live on', data: 'live' }]}
      onPick={r => (r.data === 'end' ? onEnd() : onContinue())} />
  );
}
