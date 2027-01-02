import { describe, expect, it } from 'vitest';
import { optionLabel } from './Panels';

describe('talk menu labels', () => {
  it('drops the name, bond and role the panel already shows', () => {
    expect(optionLabel('Give a gift', 'Zug Ashborn (Friend, noble): 15 gold', 'Zug Ashborn')).toBe('Give a gift: 15 gold');
    expect(optionLabel('Spend time with', 'Odo (Stranger, trader)', 'Odo')).toBe('Spend time with');
    expect(optionLabel('Trade', 'Buy bread', 'Odo')).toBe('Buy bread');
  });
});
