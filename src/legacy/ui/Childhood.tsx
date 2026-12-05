import { useGame, LogList, Section } from './common';
import { CHILD_FOCUS, childFocus } from '../engine/phases';
import { Portrait, specFromState } from '../art/Portrait';
import { Scene } from '../art/Scene';
import { AffinityList } from './Hero';
import { age, bg, race } from '../engine/core';
import { startChildYear } from '../engine/phases';

export function Childhood() {
  const { s, act } = useGame();
  return (
    <div className="stack">
      <Scene locId={s.location} height={130}>
        <div className="scene-portrait"><Portrait spec={specFromState(s)} size={86} /></div>
        <div className="scene-caption"><b>Childhood · Age {age(s)}</b><div className="small">{bg(s).name}, {race(s).name}</div></div>
      </Scene>
      {s.childStep === 'focus' ? (
        <Section title={`How do you spend your ${age(s)}th year?`}>
          <div className="stack-s">{CHILD_FOCUS.map(f => (
            <button key={f.id} className="btn choice-btn" onClick={() => act(g => childFocus(g, f.id))}><b>{f.name}</b><span className="small muted"> — {f.desc}</span></button>
          ))}</div>
        </Section>
      ) : !s.pending && <button className="btn primary" onClick={() => act(g => startChildYear(g))}>Continue</button>}
      <Section title="Magical leanings"><p className="small muted">Everything you do shapes which affinities feel natural. At 13 you'll choose your main affinities.</p><AffinityList compact /></Section>
      <Section title="Memories"><LogList max={8} /></Section>
    </div>
  );
}
