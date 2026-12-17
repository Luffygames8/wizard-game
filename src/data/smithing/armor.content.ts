/**
 * Armor patterns (§8.2): body (light / medium / heavy) at common/fine/masterwork, helms, shields and beast barding.
 * Light armor carries 'nimble' (easier to flee); heavy armor carries 'cumbersome' (−1 speed, −10 max stamina) in
 * exchange for much more defense. Barding is worn by your beast (flag `barding_def`).
 */
import { content } from '../schemas';

export default content('armor', [
  // ---------------------------------------------------------------- body: light
  { id: 'padded_jerkin', name: 'Padded Jerkin', slot: 'body', grade: 'common', defense: 2, value: 10, abilities: ['nimble'],
    desc: 'Light armor. Quilted linen stuffed with wool. Stops a knife cut, and you can still run in it.' },
  { id: 'leather_armor', name: 'Leather Armor', slot: 'body', grade: 'common', defense: 3, value: 20, abilities: ['nimble'],
    desc: 'Light armor. Boiled leather plates over a cloth coat. The standard kit of hunters and scouts.' },
  { id: 'studded_leather', name: 'Studded Leather', slot: 'body', grade: 'fine', defense: 5, value: 55, abilities: ['nimble'],
    desc: 'Light armor. Leather riveted with steel studs at the vital points. Quiet enough for night work.' },
  { id: 'shadowweave_leathers', name: 'Shadowweave Leathers', slot: 'body', grade: 'masterwork', defense: 7, value: 170, abilities: ['nimble'],
    desc: 'Light armor. Layered leathers stitched with dark silk. Turns blades and swallows the sound of your steps.' },
  // ---------------------------------------------------------------- body: medium
  { id: 'chain_shirt', name: 'Chain Shirt', slot: 'body', grade: 'common', defense: 5, value: 40,
    desc: 'Medium armor. Riveted iron rings to the hips. It jingles, and it saves lives.' },
  { id: 'scale_hauberk', name: 'Scale Hauberk', slot: 'body', grade: 'fine', defense: 7, value: 75,
    desc: 'Medium armor. Overlapping steel scales on a leather coat, like a fish that went to war.' },
  { id: 'brigandine', name: 'Masterwork Brigandine', slot: 'body', grade: 'masterwork', defense: 9, value: 190,
    desc: 'Medium armor. Small steel plates riveted inside a velvet coat. As strong as plate, almost as light as leather.' },
  // ---------------------------------------------------------------- body: heavy
  { id: 'banded_mail', name: 'Banded Mail', slot: 'body', grade: 'common', defense: 8, value: 60, abilities: ['cumbersome'],
    desc: 'Heavy armor. Strips of iron over mail. Hot, loud, exhausting, and very hard to cut through.' },
  { id: 'plate_armor', name: 'Plate Armor', slot: 'body', grade: 'fine', defense: 11, value: 120, abilities: ['cumbersome'],
    desc: 'Heavy armor. A full harness of steel plate. You will need help getting into it and a reason to wear it.' },
  { id: 'knights_plate', name: 'Knight\'s Plate', slot: 'body', grade: 'masterwork', defense: 14, value: 280, abilities: ['cumbersome'],
    desc: 'Heavy armor. Fluted, fitted and blued. Built for one body and the wars of Aldermere\'s nobility.' },
  // ---------------------------------------------------------------- head
  { id: 'leather_cap', name: 'Leather Cap', slot: 'head', grade: 'common', defense: 1, value: 8,
    desc: 'A hardened leather cap. Better than your skull alone.' },
  { id: 'iron_helm', name: 'Iron Helm', slot: 'head', grade: 'common', material: 'iron', defense: 2, value: 20,
    desc: 'A simple iron cap with a nasal bar. Rings like a bell when hit.' },
  { id: 'visored_helm', name: 'Visored Helm', slot: 'head', grade: 'fine', defense: 3, value: 55,
    desc: 'A closed helm with a hinged visor. You see less and survive more.' },
  { id: 'great_helm', name: 'Masterwork Great Helm', slot: 'head', grade: 'masterwork', defense: 5, value: 160,
    desc: 'A dwarf-made great helm, its eye-slits cut so cleverly you barely notice them.' },
  // ---------------------------------------------------------------- shield
  { id: 'buckler', name: 'Buckler', slot: 'shield', grade: 'common', defense: 1, value: 10,
    desc: 'A fist-sized steel shield for parrying. Fits on a belt.' },
  { id: 'round_shield', name: 'Round Shield', slot: 'shield', grade: 'common', defense: 2, value: 20,
    desc: 'Linden boards and an iron boss. The shield of every Northmarch raider.' },
  { id: 'kite_shield', name: 'Kite Shield', slot: 'shield', grade: 'fine', defense: 4, value: 60,
    desc: 'A tall, tapered shield that guards the leg as well as the body. A knight\'s choice.' },
  { id: 'tower_shield', name: 'Masterwork Tower Shield', slot: 'shield', grade: 'masterwork', defense: 6, value: 180, abilities: ['cumbersome'],
    desc: 'A wall you carry. Arrows bounce off it; so does your ability to move quickly.' },
  // ---------------------------------------------------------------- barding
  { id: 'leather_barding', name: 'Leather Barding', slot: 'barding', grade: 'common', defense: 3, value: 40,
    desc: 'Fitted leather coverings for a beast\'s flanks and neck. Keeps claws and arrows off your companion.' },
  { id: 'mail_barding', name: 'Mail Barding', slot: 'barding', grade: 'fine', defense: 5, value: 90,
    desc: 'A mail coat cut to a beast\'s shape. Most animals hate it for a season and then forget it is there.' },
  { id: 'plate_barding', name: 'Masterwork Plate Barding', slot: 'barding', grade: 'masterwork', defense: 8, value: 230,
    desc: 'Articulated plates for a war-beast. A smith must measure the animal, which is the hard part.' },
]);
