/** Seeded NPC name generation by race. Unknown races fall back to the common pool. */
import { pick, type RngHolder } from '../../core';

const POOLS: Record<string, { first: string[]; last: string[] }> = {
  human: {
    first: ['Aldo', 'Berit', 'Cassian', 'Della', 'Edric', 'Fiora', 'Gareth', 'Helene', 'Ivo', 'Jessa', 'Konrad', 'Lisbet', 'Matthis', 'Nell', 'Osric', 'Petra', 'Roland', 'Sabine', 'Tobin', 'Ulla', 'Viktor', 'Willa'],
    last: ['Ashdown', 'Brightwater', 'Cole', 'Dunmore', 'Fairweather', 'Greaves', 'Hale', 'Ironside', 'Marsh', 'Penrose', 'Redfern', 'Stroud', 'Thorne', 'Vance', 'Whitlock'],
  },
  elf: {
    first: ['Aelith', 'Caerwyn', 'Elowen', 'Faelar', 'Ilyra', 'Lirael', 'Maelis', 'Nimriel', 'Saelith', 'Thalion', 'Vaeryn', 'Yllaria'],
    last: ['of the Silver Bough', 'Dawnleaf', 'Moonbrook', 'Starweave', 'Windsong', 'Thistlebloom', 'Mistvale'],
  },
  dwarf: {
    first: ['Borin', 'Dagna', 'Durgan', 'Helga', 'Korri', 'Magda', 'Orsik', 'Rurik', 'Sigrun', 'Thrain', 'Vonda', 'Yorvik'],
    last: ['Anvilborn', 'Coalbeard', 'Deepdelver', 'Flintfist', 'Granitehand', 'Ironvein', 'Stoneward'],
  },
  orc: {
    first: ['Brakka', 'Durza', 'Garok', 'Hruna', 'Krag', 'Murgha', 'Ogrim', 'Rasha', 'Thrak', 'Urza', 'Vorka', 'Zug'],
    last: ['Bloodtusk', 'Ironjaw', 'Skullsplitter', 'Stormhide', 'Ashborn', 'Redfang'],
  },
  halfling: {
    first: ['Bramble', 'Cosmo', 'Daisy', 'Fennick', 'Hollis', 'Juniper', 'Merry', 'Pip', 'Rosie', 'Tansy', 'Wendel'],
    last: ['Applebrook', 'Butterburr', 'Goodbarrel', 'Hillfoot', 'Quickstep', 'Underbough'],
  },
  beastfolk: {
    first: ['Ash', 'Briar', 'Fang', 'Grey', 'Kesh', 'Lark', 'Mira', 'Rook', 'Sable', 'Tal', 'Vex'],
    last: ['Longstride', 'Nightpelt', 'Swiftclaw', 'Thornmane', 'Wildrun', 'Greyhowl'],
  },
  dragonkin: {
    first: ['Arjhan', 'Balasar', 'Kava', 'Medrash', 'Nala', 'Rhogar', 'Sora', 'Torinn', 'Vyrax', 'Zhera'],
    last: ['Emberscale', 'Flamecrest', 'Goldhorn', 'Stormwing', 'Ashclaw'],
  },
};
const COMMON = POOLS.human;

export function npcName(s: RngHolder, race: string): string {
  const p = POOLS[race] ?? COMMON;
  return `${pick(s, p.first)} ${pick(s, p.last)}`;
}
