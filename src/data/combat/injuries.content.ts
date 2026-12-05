/**
 * Lasting injuries (§3). Mods use the combat targets of Agent L:
 *   combat:atk|def|spd|hp, combat:tag:<tag>, combat:kind:<kind>, combat:system:<system>, combat:taken:<element>, combat:picks
 * cure: ";"-separated requirements (service:<id>, gold:<n>, item:<id>, itemTag:<tag>, flag:<id>).
 * permanent:false injuries also mend on their own over time.
 */
import { content } from '../schemas';

export default content('injury', [
  { id: 'lost_eye', name: 'Lost Eye', desc: 'Depth is a guess now. Bows and fine work suffer.', permanent: true, cure: 'itemTag:regrowth;service:temple',
    mods: [{ target: 'combat:tag:ranged', mul: 0.6 }, { target: 'combat:tag:precision', mul: 0.7 }, { target: 'combat:spd', add: -1 }] },
  { id: 'cursed_arm', name: 'Cursed Arm', desc: 'Black veins crawl under the skin. The arm obeys, slowly, and healing magic slides off it.', permanent: true, cure: 'service:temple;gold:200',
    mods: [{ target: 'combat:atk', mul: 0.85 }, { target: 'combat:kind:heal', mul: 0.5 }] },
  { id: 'ruined_lungs', name: 'Ruined Lungs', desc: 'Fumes or smoke scarred your lungs. You tire fast and cannot use breath techniques.', permanent: true, cure: 'itemTag:panacea',
    mods: [{ target: 'res:stamina:max', add: -15 }, { target: 'combat:tag:breath', mul: 0 }, { target: 'combat:kind:flee', mul: 0.7 }] },
  { id: 'broken_leg', name: 'Broken Leg', desc: 'You limp. Running away is hard; it will knit in time.', permanent: false, cure: 'service:temple;gold:40',
    mods: [{ target: 'attr:agility', add: -2 }, { target: 'combat:spd', add: -3 }, { target: 'combat:kind:flee', mul: 0.5 }] },
  { id: 'burn_scars', name: 'Burn Scars', desc: 'Tight, shining skin. Strangers stare, but fire bites a little less.', permanent: true, cure: 'itemTag:regrowth',
    mods: [{ target: 'attr:charisma', add: -1 }, { target: 'combat:taken:fire', mul: 0.9 }] },
  { id: 'cracked_ribs', name: 'Cracked Ribs', desc: 'Every breath is a knife. Your guard sags.', permanent: false, cure: 'service:temple;gold:25',
    mods: [{ target: 'combat:def', add: -2 }, { target: 'res:stamina:max', add: -5 }] },
  { id: 'shattered_hand', name: 'Shattered Hand', desc: 'Badly set bones. Fine strikes and close fighting suffer.', permanent: true, cure: 'service:temple;gold:120',
    mods: [{ target: 'combat:tag:precision', mul: 0.6 }, { target: 'combat:tag:melee', mul: 0.8 }] },
  { id: 'torn_shoulder', name: 'Torn Shoulder', desc: 'Heavy swings hurt. Rest will mend it.', permanent: false, cure: 'service:temple;gold:30',
    mods: [{ target: 'combat:tag:heavy', mul: 0.7 }, { target: 'attr:might', add: -1 }] },
  { id: 'deep_scar', name: 'Deep Facial Scar', desc: 'A blade opened your face. Polite company flinches; rough company listens.', permanent: true, cure: 'itemTag:regrowth',
    mods: [{ target: 'attr:charisma', add: -1 }, { target: 'meter:infamy', mul: 1.1 }] },
  { id: 'nightmares', name: 'Nightmares', desc: 'What you saw follows you into sleep.', permanent: false, cure: 'service:temple',
    mods: [{ target: 'res:sanity:max', add: -10 }] },
  { id: 'frostbitten_fingers', name: 'Frostbitten Fingers', desc: 'Numb, blackened fingertips.', permanent: true, cure: 'service:temple;gold:60',
    mods: [{ target: 'attr:agility', add: -1 }, { target: 'combat:tag:precision', mul: 0.8 }] },
  { id: 'poisoned_blood', name: 'Poisoned Blood', desc: 'Venom lingers in you, sapping your vigor.', permanent: true, cure: 'itemTag:antidote',
    mods: [{ target: 'res:health:max', add: -8 }] },
  { id: 'withered_arm', name: 'Withered Arm', desc: 'Death-touched flesh, grey and weak.', permanent: true, cure: 'itemTag:regrowth;service:temple',
    mods: [{ target: 'attr:might', add: -2 }, { target: 'combat:tag:melee', mul: 0.8 }] },
  { id: 'spirit_scar', name: 'Spirit Scar', desc: 'Something tore at your soul. Magic flows through you unevenly.', permanent: true, cure: 'service:temple;gold:250',
    mods: [{ target: 'combat:system:magic', mul: 0.8 }, { target: 'res:mana:max', add: -10 }] },
  { id: 'lost_fingers', name: 'Lost Fingers', desc: 'Two fingers gone. Bowstrings and fine grips betray you.', permanent: true,
    mods: [{ target: 'combat:tag:precision', mul: 0.75 }, { target: 'combat:tag:ranged', mul: 0.8 }] },
  { id: 'concussion', name: 'Concussion', desc: 'Your head rings and thoughts slip away. It fades with time.', permanent: false, cure: 'service:temple;gold:20',
    mods: [{ target: 'attr:intellect', add: -2 }, { target: 'combat:picks', add: -1 }] },
]);
