/** Institutions (Agent I): academies (§10), guilds (§16), work & contracts (§17). */
import { installAcademy } from './academy';
import { installGuilds } from './guilds';
import { installContracts } from './contracts';
import { installOptions } from './options';
import { installAcademyLife } from './academylife';
import { installAdventurers } from './adventurers';
import { installRecruit } from './recruit';

export function install() {
  installAcademyLife();
  installAcademy();
  installGuilds();
  installContracts();
  installAdventurers();
  installOptions();
  installRecruit();
}
export { academyView, enrollment } from './academy';
export { openLetters, offersFor } from './recruit';
export { guildView, mainGuild, guildRank, promotionNeeds, topRank } from './guilds';
export { peers, evaluationRank, contractCategory } from './adventurers';
export { board, contractView, bestAssignments, validateAssignments, contractOdds, payFor } from './contracts';
