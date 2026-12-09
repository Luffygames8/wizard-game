/** Institutions (Agent I): academies (§10), guilds (§16), work & contracts (§17). */
import { installAcademy } from './academy';
import { installGuilds } from './guilds';
import { installContracts } from './contracts';
import { installOptions } from './options';
import { registerMode } from '../../core';
import { enrollment } from './academy';

export function install() {
  /** Academy mode (roadmap §5.2/§5.3): story time runs slower for the doom clock while enrolled. Full academy-only
   *  action rules, schedules and leave arrive with the academy overhaul (roadmap Phase 4); for now every action stays allowed. */
  registerMode({ id: 'academy', name: 'Academy', priority: 30, pace: 0.35, active: s => !!enrollment(s), allows: () => true });
  installAcademy();
  installGuilds();
  installContracts();
  installOptions();
}
export { academyView, enrollment } from './academy';
export { guildView, mainGuild, guildRank, promotionNeeds } from './guilds';
export { board, contractView, bestAssignments, validateAssignments, contractOdds, payFor } from './contracts';
