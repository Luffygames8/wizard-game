/** Bottom sheet (modal) used for pickers and dialogs. */
import type { ReactNode } from 'react';

export default function Sheet({ title, onClose, children, footer }: { title: ReactNode; onClose?: () => void; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="modal-back" onClick={e => { if (e.target === e.currentTarget && onClose) onClose(); }}>
      <div className="modal sheet" role="dialog" aria-modal="true">
        <div className="sheet-head">
          <h2 className="grow">{title}</h2>
          {onClose && <button className="btn small" onClick={onClose} aria-label="Close">Close</button>}
        </div>
        <div className="sheet-body">{children}</div>
        {footer && <div className="sheet-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function Bar({ cur, max, color, label }: { cur: number; max: number; color: string; label?: string }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (cur / max) * 100)) : 0;
  return (
    <div className="bar" title={label}>
      <div className="bar-fill" style={{ width: `${pct}%`, background: color }} />
      <div className="bar-label">{label ? `${label} ` : ''}{Math.round(Math.min(cur, max))}/{Math.round(max)}</div>
    </div>
  );
}
