/** The Start menu: a compact green-and-parchment panel over the world. Character, Bag, Map, Journal, Records, Save, Settings. No gameplay actions live here. */
import { useState } from 'react';
import { MenuList, PixIcon, useListInput, type MenuEntry } from './components';

export type StartPage = 'character' | 'bag' | 'map' | 'journal' | 'records' | 'save' | 'settings';
export const START_ENTRIES: (MenuEntry & { id: StartPage })[] = [
  { id: 'character', label: 'Character', icon: 'character' },
  { id: 'bag', label: 'Bag', icon: 'bag' },
  { id: 'map', label: 'Map', icon: 'map' },
  { id: 'journal', label: 'Journal', icon: 'journal' },
  { id: 'records', label: 'Records', icon: 'records' },
  { id: 'save', label: 'Save', icon: 'save' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];

export default function StartMenu({ onClose, onPage }: { onClose: () => void; onPage: (p: StartPage) => void }) {
  const [index, setIndex] = useState(0);
  const choose = (i: number) => onPage(START_ENTRIES[i].id);
  useListInput({ count: START_ENTRIES.length, index, setIndex, onChoose: () => choose(index), onCancel: onClose });
  return (
    // the backdrop lets touches through, so the on-screen pad (B and Start included) keeps working while the menu is open
    <div className="rpg rpg-start-back">
      <nav className="rpg-panel rpg-start" aria-label="Start menu">
        <div className="rpg-start-top"><PixIcon name="records" size={20} />MENU</div>
        <div className="rpg-body">
          <MenuList items={START_ENTRIES} index={index} onIndex={setIndex} onChoose={e => choose(START_ENTRIES.findIndex(x => x.id === e.id))} />
        </div>
      </nav>
    </div>
  );
}
