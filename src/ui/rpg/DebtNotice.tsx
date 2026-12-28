/** A debt put in front of the player: how much, what carrying it does and how to pay. It stays until answered. */
import type { RunState } from '../../core';

export default function DebtNotice({ s, kind, onRepay, onSeen }: { s: RunState; kind: 'new' | 'last'; onRepay: () => void; onSeen: () => void }) {
  const pay = Math.min(s.gold, s.debt.amount);
  return (
    <div className="rpg-confirm-back">
      <div className="card stack-s debt-notice" role="alertdialog" aria-modal="true" aria-label="Debt notice">
        <b>{kind === 'new' ? 'You owe money' : 'Your creditors will not wait much longer'}</b>
        <p>You owe <b>{s.debt.amount} gold</b>. You have {s.gold} gold.</p>
        <p>{kind === 'new'
          ? 'It grows by a tenth every season. If it stays unpaid for six seasons, creditors take everything and your life ends in a debtors’ prison.'
          : `It has gone unpaid for ${s.debt.overdue} seasons. At six, creditors take everything and your life ends in a debtors’ prison.`}</p>
        <p className="small">Repay from the Start menu, “Repay what you owe”. Paying at least a quarter at once buys back two seasons.</p>
        <div className="row gap">
          {pay > 0 && <button className="btn" onClick={onRepay}>Repay {pay} gold now</button>}
          <button className="btn" onClick={onSeen}>I understand</button>
        </div>
      </div>
    </div>
  );
}
