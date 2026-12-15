/** Standing system (Agent G): §11 standing meters' gameplay, §12 feats & titles, §15 noble rank & royalty. */
import { registerPostAction, registerRunStart, registerSeasonHook, type RunState } from '../../core';
import { installFeats, autoGrant } from './feats';
import { installNoble, meetObligation } from './noble';
import { installMeters } from './meters';
import { installLaw } from './law';
import { installOptions } from './options';

/** Convention: an event choice may set flag `obligation_met` to fulfill the current noble obligation. */
function consumeObligationFlag(s: RunState) {
  if (!s.flags.obligation_met) return;
  delete s.flags.obligation_met;
  meetObligation(s);
}

export function install() {
  installFeats();
  installNoble();
  installMeters();
  installLaw();
  installOptions();
  registerPostAction('standing:obligation_flag', consumeObligationFlag);
  registerPostAction('standing:grant', autoGrant);
  registerSeasonHook('standing:grant', 580, autoGrant);
  registerRunStart('standing:init', 500, autoGrant);
}
export { standingView } from './view';
export { featCount, hasFeat, titleEarned } from './feats';
export { arrestChance } from './law';
