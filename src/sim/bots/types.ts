import type { RunState } from '../../core/state';
import type { ChoiceView } from '../../core/events';
import type { RngHolder } from '../../core/rng';
import type { RoomView } from '../../systems/dungeons';
import type { Weights } from '../policy';

export interface Decision { id: string; params?: any }
export interface BotCtx {
  /** the bot's own RNG (seeded from the run seed) so bot randomness never shifts the game's dice */
  rng: RngHolder;
  /** free per-run memory */
  mem: Record<string, any>;
}
export interface Bot {
  id: string;
  /** weights used for event / room choices */
  weights: Weights;
  /** pick the next action (no event or room is pending) */
  act(s: RunState, ctx: BotCtx): Decision;
  chooseEvent?(s: RunState, views: ChoiceView[], ctx: BotCtx): number;
  chooseRoom?(s: RunState, view: RoomView, ctx: BotCtx): number | string;
  /** Phase 11: after a secured victory, end the story (default) or live on */
  chooseVictory?(s: RunState, ctx: BotCtx): 'end' | 'continue';
  /** fixed class for this bot (sensible bots); otherwise the sim picks */
  cls?: string;
}
