/** Display only: older New Life saves named the household adult "(your parent)" while every scene calls them your guardian. Nothing saved changes. */
import type { RunState } from '../../core';

export const shown = (s: RunState, text: string) => (s.flags['opening:life'] ? text.replace(/\(your parent\)/g, '(your guardian)') : text);
