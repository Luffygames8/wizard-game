/**
 * Weapon patterns (§8.1): every martial weapon type at common / fine / masterwork. These are also the base patterns
 * for `smith_forge` and Unique projects. Patterns without a `material` take the forged material's name
 * ("Steel Arming Sword"); the starting-kit ids (iron_sword, smith_hammer, …) carry their material.
 * Power anchors: common 4–10 · fine 7–13 · masterwork 10–18. Value anchors: common 12–40 · fine ~60 · masterwork 160–220.
 */
import { content } from '../schemas';

export default content('weapon', [
  // ---------------------------------------------------------------- sword
  { id: 'iron_sword', name: 'Iron Sword', type: 'sword', grade: 'common', material: 'iron', power: 8, value: 30,
    desc: 'A plain iron blade, notched by whoever carried it before you. It will do.' },
  { id: 'arming_sword', name: 'Arming Sword', type: 'sword', grade: 'common', power: 8, value: 30,
    desc: 'The one-handed sword of every guard and sellsword in Aldermere. Easy to make, easy to learn.' },
  { id: 'steel_sword', name: 'Steel Sword', type: 'sword', grade: 'fine', material: 'steel', power: 11, value: 60,
    desc: 'A Hammerdeep blade with a clean temper line. It rings when you flick it.' },
  { id: 'knights_longsword', name: 'Knight\'s Longsword', type: 'sword', grade: 'fine', power: 11, value: 65,
    desc: 'Hand-and-a-half grip, long cross-guard. A sword for someone who expects to be challenged.' },
  { id: 'masterwork_longsword', name: 'Masterwork Longsword', type: 'sword', grade: 'masterwork', power: 15, value: 180,
    desc: 'Folded, balanced and signed under the hilt. A smith\'s reputation rides on a blade like this.' },
  // ---------------------------------------------------------------- greatsword
  { id: 'greatsword', name: 'Greatsword', type: 'greatsword', grade: 'common', power: 10, value: 40,
    desc: 'As long as a man is tall. Slow to swing, hard to stop.' },
  { id: 'claymore', name: 'Northmarch Claymore', type: 'greatsword', grade: 'fine', power: 13, value: 75,
    desc: 'A clan greatsword with down-swept quillons, made for breaking shield walls in the snow.' },
  { id: 'executioner_blade', name: 'Executioner\'s Blade', type: 'greatsword', grade: 'masterwork', power: 18, value: 220,
    desc: 'Broad, square-tipped and perfectly weighted. It was made for one stroke, and it never needs a second.' },
  // ---------------------------------------------------------------- spear
  { id: 'iron_spear', name: 'Iron Spear', type: 'spear', grade: 'common', material: 'iron', power: 7, value: 25,
    desc: 'An ash shaft and an iron head. The oldest answer to a charging enemy.' },
  { id: 'ash_spear', name: 'Ash Spear', type: 'spear', grade: 'common', power: 7, value: 25,
    desc: 'A militia spear. Keeps wolves, bandits and cavalry at arm\'s length plus six feet.' },
  { id: 'winged_spear', name: 'Winged Spear', type: 'spear', grade: 'fine', power: 10, value: 60,
    desc: 'Lugs below the head stop it sinking too deep, so it comes back out for the next one.' },
  { id: 'dragoon_lance', name: 'Dragoon Lance', type: 'spear', grade: 'masterwork', power: 14, value: 180,
    desc: 'A long fluted war-spear, light enough to throw and strong enough to stop a charging boar.' },
  // ---------------------------------------------------------------- axe
  { id: 'hand_axe', name: 'Hand Axe', type: 'axe', grade: 'common', power: 7, value: 20,
    desc: 'Half tool, half weapon. Splits firewood in the morning and helmets in the afternoon.' },
  { id: 'battle_axe', name: 'Battle Axe', type: 'axe', grade: 'common', power: 9, value: 35,
    desc: 'A broad crescent head on a hickory haft. Brutal, simple, loud.' },
  { id: 'bearded_axe', name: 'Bearded Axe', type: 'axe', grade: 'fine', power: 11, value: 60,
    desc: 'The hooked lower edge hauls shields down and riders off. A Skaldhold favorite.' },
  { id: 'clansman_greataxe', name: 'Clansman\'s Greataxe', type: 'axe', grade: 'masterwork', power: 16, value: 200,
    desc: 'Twin-bladed and etched with a clan\'s lineage. Northmarch chieftains are buried with axes like this.' },
  // ---------------------------------------------------------------- bow
  { id: 'hunting_bow', name: 'Hunting Bow', type: 'bow', grade: 'common', power: 6, value: 25,
    desc: 'A yew self-bow for deer and rabbits. It works on bandits too.' },
  { id: 'shortbow', name: 'Shortbow', type: 'bow', grade: 'common', power: 6, value: 22,
    desc: 'Short enough to shoot from horseback or a crowded alley.' },
  { id: 'recurve_bow', name: 'Recurve Bow', type: 'bow', grade: 'fine', power: 9, value: 60,
    desc: 'Horn, wood and sinew glued in layers. Small, fierce and fussy about damp weather.' },
  { id: 'warden_longbow', name: 'Warden\'s Longbow', type: 'bow', grade: 'masterwork', power: 13, value: 180,
    desc: 'The bow of the Sylvan wardens. An expert can put an arrow through a ring at two hundred paces.' },
  // ---------------------------------------------------------------- dagger
  { id: 'dagger', name: 'Dagger', type: 'dagger', grade: 'common', power: 5, value: 15,
    desc: 'A plain double-edged knife. Everyone carries one; few think of it as a weapon until it is too late.' },
  { id: 'stiletto', name: 'Stiletto', type: 'dagger', grade: 'fine', power: 8, value: 55,
    desc: 'A thin, edgeless spike that slides between rings of mail. Favored by people who do not want a fair fight.' },
  { id: 'shadow_dirk', name: 'Shadow Dirk', type: 'dagger', grade: 'masterwork', power: 11, value: 170,
    desc: 'Blackened steel, no shine, no sound in the sheath. Sold quietly and never signed.' },
  // ---------------------------------------------------------------- unarmed
  { id: 'cestus', name: 'Cestus', type: 'unarmed', grade: 'common', power: 4, value: 12,
    desc: 'Leather wraps with iron studs. Turns a fist into a club, and keeps your knuckles in one piece.' },
  { id: 'spiked_gauntlets', name: 'Spiked Gauntlets', type: 'unarmed', grade: 'fine', power: 7, value: 50,
    desc: 'Articulated steel gloves with knuckle spikes. Catch a blade, then punch its owner.' },
  { id: 'warfist_gauntlets', name: 'Warfist Gauntlets', type: 'unarmed', grade: 'masterwork', power: 10, value: 160,
    desc: 'Masterwork gauntlets made for the Skald Dojo, so finely jointed you can thread a needle in them.' },
  // ---------------------------------------------------------------- staff
  { id: 'oak_staff', name: 'Oak Staff', type: 'staff', grade: 'common', power: 5, value: 15,
    desc: 'A walking stick of seasoned oak, iron-shod at both ends. Good for leaning on and for cracking skulls.' },
  { id: 'quarterstaff', name: 'Quarterstaff', type: 'staff', grade: 'common', power: 5, value: 12,
    desc: 'Six feet of hardwood. Every roadside brawler and pilgrim knows the spin.' },
  { id: 'rune_staff', name: 'Rune Staff', type: 'staff', grade: 'fine', power: 8, value: 70, magical: true,
    desc: 'Inlaid with silver runes that hold a spell\'s shape. A wizard uses it fully; anyone can still hit with it.' },
  { id: 'archmage_staff', name: 'Archmage\'s Staff', type: 'staff', grade: 'masterwork', power: 12, value: 220, magical: true,
    desc: 'A crystal-crowned staff from the Royal Arcanum workshops. It keeps a faint charge, like a held breath.' },
  // ---------------------------------------------------------------- hammer
  { id: 'smith_hammer', name: 'Smith\'s Hammer', type: 'hammer', grade: 'common', material: 'iron', power: 6, value: 15,
    desc: 'Your forge hammer. It shapes iron all day and, if pressed, shapes skulls.' },
  { id: 'maul', name: 'Maul', type: 'hammer', grade: 'common', power: 9, value: 35,
    desc: 'A sledge with a fighting grip. Armor does not stop it, only spreads the bruise.' },
  { id: 'war_hammer', name: 'War Hammer', type: 'hammer', grade: 'fine', material: 'steel', power: 11, value: 65,
    desc: 'A steel head with a flat face and a back spike. The knight-killer of the Aldermere wars.' },
  { id: 'siege_maul', name: 'Siege Maul', type: 'hammer', grade: 'masterwork', power: 17, value: 210,
    desc: 'Dwarf-forged, banded in runes, heavy enough to break a gatehouse door. Or the person behind it.' },
  // ---------------------------------------------------------------- mace
  { id: 'flanged_mace', name: 'Flanged Mace', type: 'mace', grade: 'common', power: 8, value: 30,
    desc: 'Iron flanges on a short haft. A priest\'s weapon: it draws little blood but breaks bones.' },
  { id: 'morningstar', name: 'Morningstar', type: 'mace', grade: 'fine', power: 11, value: 60,
    desc: 'A spiked ball on a steel shaft. Ugly, effective and very hard to parry.' },
  { id: 'bishops_mace', name: 'Bishop\'s Mace', type: 'mace', grade: 'masterwork', power: 15, value: 190,
    desc: 'Gilded flanges shaped like sun-rays. Carried by the Order of Dawn\'s champions into crypts.' },
]);
