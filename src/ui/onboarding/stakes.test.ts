import { describe, expect, it } from 'vitest';
import { stakes } from './stakes';

describe('warnings before a choice that cannot be undone', () => {
  it('warns on a lesson offer and on handing a custom on', () => {
    expect(stakes('ou_lesson_nan_offer')).toMatch(/closes for good/);
    expect(stakes('ou_custom_bridge_handon')).toMatch(/final/);
  });
  it('says nothing on later lessons or ordinary scenes', () => {
    for (const id of ['ou_lesson_nan_dye_2', 'ou_custom_bridge_0_toll', 'ou_round_wren']) expect(stakes(id)).toBeUndefined();
  });
});
