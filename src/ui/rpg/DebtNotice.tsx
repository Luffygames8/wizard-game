/** A debt put in front of the player: how much, what carrying it does and how to pay. It stays until answered, and takes the pad and keys while it does. */
import { useEffect, useRef, useState } from 'react';
import type { RunState } from '../../core';
import { pushInputHandler } from './input';

export default function DebtNotice({ s, kind, canRepay, onRepay, onSeen }: { s: RunState; kind: 'new' | 'last'; canRepay: boolean; onRepay: () => void; onSeen: () => void }) {
  const pay = Math.min(s.gold, s.debt.amount);
  const offer = canRepay && pay > 0;
  const left = Math.max(1, 6 - s.debt.overdue);
  // the pad highlights one button; it starts on the one that spends nothing
  const [pick, setPick] = useState<'seen' | 'repay'>('seen');
  const now = useRef({ pick, offer, onRepay, onSeen }); now.current = { pick, offer, onRepay, onSeen };
  useEffect(() => { (document.activeElement as HTMLElement | null)?.blur?.(); }, []);
  useEffect(() => pushInputHandler(k => {
    const n = now.current;
    if (k === 'w' || k === 'n') setPick(n.offer ? 'repay' : 'seen');
    else if (k === 'e' || k === 's') setPick('seen');
    else if (k === 'a') (n.pick === 'repay' && n.offer ? n.onRepay : n.onSeen)();
  }), []);
  return (
    <div className="rpg rpg-confirm-back">
      <div className="card stack-s debt-notice" role="alertdialog" aria-modal="true" aria-label="Debt notice">
        <b>{kind === 'new' ? 'You owe money' : 'Your creditors will not wait much longer'}</b>
        <p>You owe <b>{s.debt.amount} gold</b>. You have {s.gold} gold.</p>
        <p>It grows by a tenth every season. {s.debt.overdue > 0 ? `It has gone unpaid for ${s.debt.overdue} season${s.debt.overdue > 1 ? 's' : ''}. ` : ''}
          In {left} more season{left > 1 ? 's' : ''} without enough paid, creditors take everything and your life ends in a debtors’ prison.</p>
        <p className="small">Repay from the Start menu, “Repay what you owe”. Paying a fifth or more at once buys back two seasons.
          {!canRepay && pay > 0 ? ' You can repay once what is in front of you is done.' : ''}</p>
        <div className="row gap">
          {offer && <button className={`btn${pick === 'repay' ? ' padsel' : ''}`} onClick={onRepay}>Repay {pay} gold now{pay < s.debt.amount * 0.2 ? ' (buys no time)' : ''}</button>}
          <button className={`btn${pick === 'seen' ? ' padsel' : ''}`} onClick={onSeen}>I understand</button>
        </div>
      </div>
    </div>
  );
}
