/** Planning a childhood's time (S4, S18): the morning lesson and one tried interest for the afternoons, for a week or until something happens. The engine checks and runs the plan. */
import { useState } from 'react';
import type { RunState } from '../../core';
import { lastRoutine, routineOpen, weekOptions, type RoutinePlan, type WeekPlan } from '../../systems/morning/week';
import { MenuList, PageFrame, Panel, useListInput, type MenuEntry } from './components';

const SPANS = [{ id: undefined, label: 'One week' }, { id: 'season', label: 'To the season\'s end' }, { id: 'something', label: 'Until something happens' }] as const;

export default function WeekPage({ s, onBack, onLive }: { s: RunState; onBack: () => void; onLive: (action: 'child_week' | 'child_routine', p: WeekPlan | RoutinePlan) => void }) {
  const o = weekOptions(s);
  const options = typeof o === 'string' ? { lessonOffered: false, interests: [] } : o;
  const last = lastRoutine(s);
  const [lesson, setLesson] = useState(options.lessonOffered && (last?.lesson ?? true));
  // without a lesson to take, start on something to do, so the first press is never a dead end
  const [interest, setInterest] = useState(() => { const was = options.interests.findIndex(i => i.id === last?.interest); return was < 0 && !last && !options.lessonOffered && options.interests.length ? 0 : was; });
  // with nothing to choose yet, a plain week is not a plan: only the longer stretches are offered, and the time can be let pass at once
  const empty = !options.lessonOffered && !options.interests.length;
  const spans = empty ? SPANS.filter(x => x.id) : SPANS;
  const [span, setSpan] = useState(() => { const was = spans.findIndex(x => x.id === last?.until); return was >= 0 ? was : empty ? spans.findIndex(x => x.id === 'something') : 0; });
  const [index, setIndex] = useState(0);
  const chosen = options.interests[interest];
  const until = spans[span].id;
  const idle = !until && !lesson && !chosen;
  const rows: MenuEntry[] = [
    ...(options.lessonOffered ? [{ id: 'lesson', label: 'Mornings', meta: lesson ? 'Lessons' : 'Free', hint: 'Tap to change' }] : []),
    ...(options.interests.length ? [{ id: 'interest', label: 'Afternoons', meta: chosen ? chosen.name : 'Free', hint: chosen ? `With ${chosen.with}` : 'Tap to change' }] : []),
    { id: 'span', label: 'For', meta: spans[span].label, hint: 'Tap to change' },
    { id: 'live', label: until ? 'Let the time pass' : 'Live the week', disabled: idle, why: 'Choose something to do, or a longer stretch.' },
  ];
  const choose = (i: number) => {
    const id = rows[i]?.id;
    if (id === 'lesson') setLesson(v => !v);
    else if (id === 'interest') setInterest(v => (v + 2) % (options.interests.length + 1) - 1);
    else if (id === 'span') setSpan(v => (v + 1) % spans.length);
    else if (id === 'live' && !idle) {
      const plan = { lesson, ...(chosen ? { interest: chosen.id } : {}) };
      if (until) onLive('child_routine', { ...plan, until }); else onLive('child_week', plan);
    }
  };
  useListInput({ count: rows.length, index, setIndex, onChoose: () => choose(index), onCancel: onBack });
  const blocked = typeof o === 'string' && o !== 'hidden' ? o : !routineOpen(s) ? 'There is nothing to plan here.' : undefined;
  return (
    <PageFrame title="Plan your time" icon="star" onBack={onBack} ownInput>
      <Panel title="Your days">
        <p className="small muted">You learn the same as by hand. Time stops passing the moment something needs you.</p>
        {!blocked && empty && <p className="small">Nothing to plan yet. Take a first lesson at your seat in the schoolroom, or let the time pass.</p>}
        {blocked ? <p>{blocked}</p>
          : <MenuList items={rows} index={index} onIndex={setIndex} onChoose={e => choose(rows.findIndex(r => r.id === e.id))} iconPx={24} />}
      </Panel>
    </PageFrame>
  );
}
