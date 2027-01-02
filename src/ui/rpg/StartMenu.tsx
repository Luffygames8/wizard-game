/** The Start menu: a compact green-and-parchment panel over the world. Character, Bag, Map, Journal, Records, Save, Settings. No gameplay actions live here, except the opening test's contextual entries (those with no place in the walking world: waiting, going home, planning, offers of a place, a calling), passed in `extra`. */
import { useState } from 'react';
import { MenuList, useListInput, type MenuEntry } from './components';

export type StartPage = 'opportunities' | 'character' | 'bag' | 'map' | 'journal' | 'records' | 'save' | 'settings' | 'awakening' | 'wait_awakening' | 'go_home' | 'week' | 'campus' | 'accept_offer' | 'apply' | 'trial' | 'decline' | 'travel_back' | 'calling' | 'deliver' | 'visit' | 'lead' | 'conclude' | 'drop' | 'rest' | 'season' | 'repay' | 'spar' | 'apprentice';
export const START_ENTRIES: (MenuEntry & { id: StartPage })[] = [
  { id: 'character', label: 'Character', icon: 'character' },
  { id: 'bag', label: 'Bag', icon: 'bag' },
  { id: 'map', label: 'Map', icon: 'map' },
  { id: 'journal', label: 'Journal', icon: 'journal' },
  { id: 'records', label: 'Records', icon: 'records' },
  { id: 'save', label: 'Save', icon: 'save' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];

export default function StartMenu({ onClose, onPage, extra = [], later = [], goal }: { onClose: () => void; onPage: (p: StartPage) => void; extra?: (MenuEntry & { id: StartPage })[]; /** things that skip or leave the town, listed last */ later?: (MenuEntry & { id: StartPage })[]; /** what to do next, shown above the entries */ goal?: string }) {
  const [index, setIndex] = useState(0);
  const entries = [...extra, ...START_ENTRIES, ...later];
  const choose = (i: number) => onPage(entries[i].id);
  useListInput({ count: entries.length, index, setIndex, onChoose: () => choose(index), onCancel: onClose });
  return (
    // the backdrop lets touches through, so the on-screen pad (B and Start included) keeps working while the menu is open
    <div className="rpg rpg-start-back">
      <nav className="rpg-panel rpg-start" aria-label="Start menu">
        <div className="rpg-start-top">MENU
          {/* the opening entries make this list long enough to cover the on-screen B and Start buttons, so the menu always carries its own way out */}
          <button className="rpg-start-close" aria-label="Close menu" onClick={onClose}>✕</button>
        </div>
        <div className="rpg-body">
          {goal && <p className="rpg-goal"><b>Next</b> {goal}</p>}
          <MenuList items={entries} index={index} onIndex={setIndex} onChoose={e => choose(entries.findIndex(x => x.id === e.id))} iconPx={24} />
        </div>
      </nav>
    </div>
  );
}
