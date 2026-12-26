/** Institutions (Agent I): academies (§10), guilds (§16), work & contracts (§17). */
import { installAcademy } from './academy';
import { installGuilds } from './guilds';
import { installContracts } from './contracts';
import { installOptions } from './options';
import { installAcademyLife } from './academylife';
import { installAdventurers } from './adventurers';
import { installRecruit } from './recruit';
import { installIntake } from './intake';
import { installAlumni } from './alumni';
import { installInheritance } from './inheritance';
import { installTerm } from './term';

export function install() {
  installAcademyLife();
  installAcademy();
  installGuilds();
  installContracts();
  installAdventurers();
  installOptions();
  installRecruit();
  installIntake();
  installTerm();
  installInheritance();
  installAlumni();
}
export { academyView, enrollment } from './academy';
export { openLetters } from './intake';
export { studentCampus, campusOf, campusDef } from './campus';
export { openParts, planProblem, coursesWanted, campusView, BREAK_ACTIVITIES } from './term';
export { guildView, mainGuild, guildRank, promotionNeeds, topRank } from './guilds';
export { peers, evaluationRank, contractCategory } from './adventurers';
export { board, contractView, bestAssignments, validateAssignments, contractOdds, payFor } from './contracts';
