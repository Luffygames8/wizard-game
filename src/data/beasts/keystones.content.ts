/**
 * Keystone beasts (§2.5): each one in the party raises the beast cap by 1 while bonded (engine: beasts `beastSlots` mod).
 * Found via rare events, dungeon bosses or quest chains (events set `encounter:<id>` or use `tame` directly).
 * One per far corner of the map; all demand an affinity OR a specific offering, and high base DCs.
 */
import { content } from '../schemas';

const lv = (L: number, m: [number, number, number, number] = [1, 1, 1, 1]) => ({
  hp: Math.round((14 + 12 * L) * m[0]), atk: Math.round((5 + 3 * L) * m[1]),
  def: Math.round((3 + 1.5 * L) * m[2]), spd: Math.round((6 + L) * m[3]),
});
const ab = (id: string, name: string, desc: string, combat: boolean, utility?: string) => ({ id, name, desc, combat, ...(utility ? { utility } : {}) });

export default content('beast', [
  {
    id: 'old_hearthshell', name: 'Old Hearthshell', rarity: 'epic', element: 'earth', keystone: true,
    desc: 'A tortoise the size of a cottage, with a garden growing on its shell. Younger beasts settle near it as if it were home. Heartland farmers say it was old when Aldermere was a village.',
    stats: lv(5, [1.6, 0.8, 1.6, 0.5]), food: 9,
    abilities: [
      ab('shell_bulwark', 'Shell Bulwark', 'Allies shelter behind its shell.', true),
      ab('walking_home', 'Walking Home', 'Carries a whole camp on its back.', false, 'carry'),
      ab('hearth_keeper', 'Hearth Keeper', 'Nothing harms what it sits beside.', false, 'guard'),
    ],
    tame: { dc: 14, affinity: ['halfling', 'earth', 'nature'], items: ['fine_wine'] },
    habitats: ['heartlands'], art: { key: 'beast_old_hearthshell', color: '#5a6a3a', color2: '#a08a5a', shape: 'tortoise' },
  },
  {
    id: 'stormcrown_eagle', name: 'Stormcrown Eagle', rarity: 'mythic', element: 'lightning', keystone: true,
    desc: 'The clans say it carries the thunder in its talons and chooses one chieftain a generation. Lesser birds follow wherever it flies.',
    stats: lv(7, [0.95, 1.15, 0.95, 1.3]), food: 12,
    abilities: [
      ab('thunder_talons', 'Thunder Talons', 'A strike that lands with a thunderclap.', true),
      ab('storm_wings', 'Storm Wings', 'Rides the storm, and carries you with it.', false, 'fly'),
      ab('crown_sight', 'Crown Sight', 'Sees the whole valley from the clouds.', false, 'scout'),
    ],
    tame: { dc: 15, affinity: ['lightning', 'air', 'clanborn', 'skyfolk'], items: ['beast_jerky'] },
    habitats: ['northmarch'], art: { key: 'beast_stormcrown_eagle', color: '#3a4050', color2: '#80c0ff', shape: 'bird' },
  },
  {
    id: 'white_hart', name: 'White Hart of Deepwood', rarity: 'legendary', element: 'nature', keystone: true,
    desc: 'Verdana\'s own messenger, a stag white as first snow with stars caught in its antlers. Every beast of the forest bows its head when it passes; to bond it is to be trusted by them all.',
    stats: lv(9, [1.1, 1, 1.05, 1.2]), food: 15,
    abilities: [
      ab('verdant_charge', 'Verdant Charge', 'Roots and thorns rise where it charges.', true),
      ab('forest_path', 'Forest Path', 'The woods open to let it pass, and you with it.', false, 'scout'),
      ab('harts_honesty', 'Hart\'s Honesty', 'It will not stand near a liar.', false, 'detect_lies'),
      ab('cleansing_spring', 'Cleansing Spring', 'Water it drinks from runs clean.', false, 'purify'),
    ],
    tame: { dc: 16, affinity: ['nature', 'elf', 'spirit'], items: ['silverleaf'] },
    habitats: ['sylvara'], art: { key: 'beast_white_hart', color: '#f8f8f0', color2: '#a0e0a0', shape: 'stag' },
  },
  {
    id: 'gatewarden', name: 'The Gatewarden', rarity: 'legendary', element: 'death', keystone: true,
    desc: 'A three-headed hound of black iron and grey flame that guards the road at Bonegate. It answers only to those who have walked out of the Underworld alive. Lesser beasts fall in line behind it out of plain terror.',
    stats: lv(10, [1.25, 1.2, 1.15, 0.95]), food: 16,
    abilities: [
      ab('three_jaws', 'Three Jaws', 'Three bites, one heartbeat.', true),
      ab('gate_vigil', 'Gate Vigil', 'Nothing passes it uninvited, living or dead.', false, 'guard'),
      ab('soul_scent', 'Soul Scent', 'Smells a lie on the breath.', false, 'detect_lies'),
    ],
    tame: { dc: 16, affinity: ['necromancy', 'death', 'revenant', 'wight', 'ghoul', 'hellborn'], items: ['underworld_writ', 'grave_salts'] },
    illegalIn: ['heartlands', 'sylvara'], habitats: ['underworld'],
    art: { key: 'beast_gatewarden', color: '#1a1a1e', color2: '#9090a8', shape: 'hound' },
  },
]);
