/**
 * The shared box for everything the game says to the player and asks them to answer: a character speaking, an event with choices, a dungeon room,
 * the report at the end of a delve, a major accomplishment. It is one frame (title bar, optional portrait slot, text, result, a cursor list of
 * choices driven by touch, the pad and the keyboard) with the differences kept as DATA, not as separate layouts:
 *  - `portrait`: a placeholder slot for an important recurring character (art arrives later); narration and rooms have none;
 *  - `bond`: the relationship as a tier WORD; the numeric value behind it is never shown;
 *  - `kind`: a style hint only ('dialogue', 'event', 'combat', 'report', 'accomplishment'); behaviour is always in the callbacks the caller passes.
 */
import type { ReactNode } from 'react';
import { BottomPanel, ChoiceRows, type MenuEntry } from '../components';

export const TIER_WORD: Record<string, string> = { crit: 'Triumph', success: 'Success', partial: 'Partial success', fail: 'Failure' };
export interface DialogueResult { text: string; notes: string[]; tone: string; tier?: string }
export type DialogueKind = 'dialogue' | 'event' | 'combat' | 'report' | 'accomplishment';
/** A row of choices: the shared list entry plus whatever the caller needs to act on it. */
export type DialogueRow<X = unknown> = MenuEntry & { data?: X };

export interface DialogueBoxProps<X = unknown> {
  title: string; tag?: string; kind?: DialogueKind;
  /** a recurring character: a framed placeholder with their initial until portraits exist */
  portrait?: { name: string };
  /** relationship tier word, e.g. "Friend". Never a number. */
  bond?: string;
  subtitle?: string;
  /** the main text, one paragraph each */
  text: string[];
  /** small supporting lines under the text (upkeep, a requirement) */
  aside?: string[];
  /** said just above the choices: one of them cannot be taken back */
  warn?: string;
  /** what the last answer changed, listed under the reply */
  changed?: string[];
  /** a one-line banner above the text (First clear, Victory secured) */
  banner?: { text: string; tier?: string };
  result?: DialogueResult;
  rows: DialogueRow<X>[];
  onPick: (row: DialogueRow<X>) => void;
  /** B closes it, for the few boxes that may be dismissed; omitted for ones that must be answered */
  onCancel?: () => void;
  /** changes when the choice list is replaced, so the cursor starts at the top */
  rowsKey?: string;
}

export function DialogueBox<X = unknown>({ title, tag, kind = 'event', portrait, bond, subtitle, text, aside, warn, changed, banner, result, rows, onPick, onCancel, rowsKey }: DialogueBoxProps<X>) {
  const head: ReactNode = (portrait || subtitle || bond) && (
    <div className="rpg-dlg-head">
      {portrait && <div className="rpg-portrait" aria-hidden="true" data-testid="portrait-slot"><span>{portrait.name.trim().charAt(0).toUpperCase()}</span></div>}
      <div className="rpg-dlg-meta">
        {subtitle && <p className="rpg-sub">{subtitle}</p>}
        {bond && <p className="rpg-bond" data-testid="bond-tier">Bond: {bond}</p>}
      </div>
    </div>
  );
  return (
    <BottomPanel modal title={title} tag={tag}>
      <div className={`rpg-dlg rpg-dlg-${kind}`}>
        {head}
        {banner && <div className={`tier tier-${banner.tier ?? 'crit'}`}>{banner.text}</div>}
        {text.map((p, i) => <p key={i} className="rpg-dialogue-text">{p}</p>)}
        {aside?.map((p, i) => <p key={i} className="small muted rpg-aside">{p}</p>)}
        {warn && <p className="rpg-stakes">{warn}</p>}
        {result && (
          <>
            {result.tier && <div className={`tier tier-${result.tier}`}>{TIER_WORD[result.tier] ?? result.tier}</div>}
            <div className={`rpg-result ${result.tone}`}>{result.text}</div>
            {result.notes.length > 0 && <ul className="rpg-notes">{result.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>}
            {!!changed?.length && <div className="rpg-changed" aria-label="What changed"><b>What changed:</b>{changed.map(n => <span key={n}> {n}</span>)}</div>}
          </>
        )}
        <ChoiceRows key={rowsKey} items={rows} onPick={e => onPick(e as DialogueRow<X>)} onCancel={onCancel} />
      </div>
    </BottomPanel>
  );
}
