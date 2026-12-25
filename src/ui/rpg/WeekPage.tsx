/** "Plan the week" (S4, opening test): choose the morning lesson and one tried interest for the afternoons, then live seven days. The engine checks and runs the plan. */
import { useState } from 'react';
import type { RunState } from '../../core';
import { weekOptions, type WeekPlan } from '../../systems/morning/week';
import { MenuList, PageFrame, Panel, useListInput, type MenuEntry } from './components';

export default function WeekPage({ s, onBack, onLive }: { s: RunState; onBack: () => void; onLive: (p: WeekPlan) => void }) {
  const o = weekOptions(s);
  const options = typeof o === 'string' ? { lessonOffered: false, interests: [] } : o;
  const [lesson, setLesson] = useState(options.lessonOffered);
  const [interest, setInterest] = useState(-1);
  const [index, setIndex] = useState(0);
  const chosen = options.interests[interest];
  const rows: MenuEntry[] = [
    ...(options.lessonOffered ? [{ id: 'lesson', label: 'Mornings', meta: lesson ? 'Lessons' : 'Free', hint: 'Tap to change' }] : []),
    ...(options.interests.length ? [{ id: 'interest', label: 'Afternoons', meta: chosen ? chosen.name : 'Free', hint: chosen ? `With ${chosen.with}` : 'Tap to change' }] : []),
    { id: 'live', label: 'Live the week', disabled: !lesson && !chosen, why: 'Choose something to do.' },
  ];
  const choose = (i: number) => {
    const id = rows[i]?.id;
    if (id === 'lesson') setLesson(v => !v);
    else if (id === 'interest') setInterest(v => (v + 2) % (options.interests.length + 1) - 1);
    else if (id === 'live' && (lesson || chosen)) onLive({ lesson, ...(chosen ? { interest: chosen.id } : {}) });
  };
  useListInput({ count: rows.length, index, setIndex, onChoose: () => choose(index), onCancel: onBack });
  return (
    <PageFrame title="Plan the week" icon="star" onBack={onBack} ownInput>
      <Panel title="Seven days">
        <p className="small muted">You learn the same as by hand. The week stops if something needs you.</p>
        {typeof o === 'string' ? <p>{o === 'hidden' ? 'There is nothing to plan yet.' : o}</p>
          : <MenuList items={rows} index={index} onIndex={setIndex} onChoose={e => choose(rows.findIndex(r => r.id === e.id))} iconPx={24} />}
      </Panel>
    </PageFrame>
  );
}
