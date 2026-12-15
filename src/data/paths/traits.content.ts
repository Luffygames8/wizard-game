import { content } from '../schemas';

const W = { 1: 30, 2: 10, 3: 4, 4: 1.2, 5: 0.3, 6: 0.12 } as const;
/**
 * Innate traits (roadmap §6.21): eyes, birthmarks and stranger things, six tiers from ordinary to divine or profane.
 * Some are cosmetic, weak, dormant, misunderstood or harmful. What a mark is and what people believe it is can differ.
 */
export default content('innateTrait', [
  // ---------------------------------------------------------------- tier 1: ordinary
  { id: 'odd_eyes', name: 'Odd Eyes', kind: 'eyes', tier: 1, nature: 'cosmetic', weight: W[1], heredity: 0.3,
    desc: 'One eye green, one grey. People remember your face.', awakenText: 'Your odd eyes are just eyes. People still remember you.',
    mods: [{ target: 'check:persuade', add: 1 }], awaken: { minAge: 1, maxAge: 99, triggers: ['age'], chance: 1 } },
  { id: 'freckled_stars', name: 'Star Freckles', kind: 'birthmark', tier: 1, nature: 'cosmetic', weight: W[1], heredity: 0.25,
    desc: 'Freckles on your shoulder in the shape of the Plough.', awakenText: 'Your star freckles mean nothing at all, which is a comfort.',
    mods: [], awaken: { minAge: 1, maxAge: 99, triggers: ['age'], chance: 1 } },
  { id: 'weak_lungs', name: 'Weak Lungs', kind: 'blood', tier: 1, nature: 'harmful', weight: W[1] / 2, heredity: 0.2,
    desc: 'You were a sickly baby and the cough never quite left.', awakenText: 'Your chest tightens on cold mornings. It always will.',
    mods: [{ target: 'res:stamina:max', mul: 0.9 }], awaken: { minAge: 6, maxAge: 99, triggers: ['age'], chance: 1 } },
  // ---------------------------------------------------------------- tier 2: uncommon
  { id: 'storm_eyes', name: 'Storm Eyes', kind: 'eyes', tier: 2, nature: 'potent', weight: W[2], heredity: 0.15,
    desc: 'Grey eyes that darken before rain.', awakenText: 'Your storm eyes clear, and you see the shape of things before they move.',
    mods: [{ target: 'combat:spd', add: 1 }, { target: 'check:perception', add: 1 }], awaken: { minAge: 8, maxAge: 30, triggers: ['training', 'stress'], chance: 0.25 } },
  { id: 'silver_eyes', name: 'Silver Eyes', kind: 'eyes', tier: 2, nature: 'potent', weight: W[2], heredity: 0.15,
    desc: 'Pale eyes with a ring of silver, said to see spirits.', awakenText: 'Your silver eyes open fully. Magic has edges now, and you can see them.',
    mods: [{ target: 'check:arcana', add: 2 }], awaken: { minAge: 8, maxAge: 30, triggers: ['training', 'mentor'], chance: 0.25 } },
  { id: 'ember_eyes', name: 'Ember Eyes', kind: 'eyes', tier: 2, nature: 'potent', weight: W[2], heredity: 0.15,
    desc: 'A fleck of red in each eye, like a coal.', awakenText: 'Your ember eyes catch light. Fire answers you a little faster.',
    mods: [{ target: 'xp:school:fire', mul: 1.15 }], awaken: { minAge: 8, maxAge: 30, triggers: ['training', 'stress'], chance: 0.25 } },
  { id: 'star_birthmark', name: 'Star Birthmark', kind: 'birthmark', tier: 2, nature: 'dormant', weight: W[2], heredity: 0.12,
    desc: 'A pale star on the back of your hand.', awakenText: 'The star on your hand warms when you study. Learning comes easier.',
    mods: [{ target: 'xp:research', mul: 1.1 }, { target: 'xp:magic', mul: 1.05 }], awaken: { minAge: 10, maxAge: 40, triggers: ['training', 'mentor'], chance: 0.2 } },
  { id: 'rune_birthmark', name: 'Rune Birthmark', kind: 'birthmark', tier: 2, nature: 'dormant', weight: W[2], heredity: 0.12,
    desc: 'A mark like a dwarven rune on your forearm.', awakenText: 'The rune on your arm wakes at the forge. Metal seems to listen.',
    mods: [{ target: 'xp:smithing', mul: 1.15 }], awaken: { minAge: 10, maxAge: 40, triggers: ['training'], chance: 0.2 } },
  { id: 'flame_birthmark', name: 'Flame Birthmark', kind: 'birthmark', tier: 2, nature: 'misunderstood', weight: W[2], heredity: 0.12,
    desc: 'A red mark like a flame, which the village took for a curse.', awakenText: 'The flame mark was never a curse. It is a gift for reagents that burn.',
    mods: [{ target: 'xp:alchemy', mul: 1.15 }], awaken: { minAge: 10, maxAge: 40, triggers: ['training', 'event'], chance: 0.2 } },
  // ---------------------------------------------------------------- tier 3: rare
  { id: 'wolfsblood', name: 'Wolfsblood', kind: 'blood', tier: 3, nature: 'harmful', weight: W[3], heredity: 0.2,
    desc: 'Something wild in your family line.', awakenText: 'The wolf in your blood wakes. You are faster, and angrier, and you sleep badly.',
    mods: [{ target: 'combat:spd', add: 2 }, { target: 'combat:atk', add: 2 }, { target: 'res:sanity:max', mul: 0.9 }], awaken: { minAge: 12, maxAge: 35, triggers: ['stress', 'event'], chance: 0.2 } },
  { id: 'hollow_voice', name: 'Hollow Voice', kind: 'voice', tier: 3, nature: 'misunderstood', weight: W[3], heredity: 0.1,
    desc: 'A voice that carries strangely, as if from far away. Some find it frightening.', awakenText: 'Your hollow voice reaches beasts and spirits as well as people.',
    mods: [{ target: 'check:persuade', add: 2 }, { target: 'xp:beasts', mul: 1.1 }], awaken: { minAge: 12, maxAge: 40, triggers: ['mentor', 'event'], chance: 0.18 } },
  // ---------------------------------------------------------------- tier 4: epic
  { id: 'dragon_eyes', name: 'Dragon Eyes', kind: 'eyes', tier: 4, nature: 'dormant', weight: W[4], heredity: 0.08,
    desc: 'Slit pupils, gold irises. Your mother never spoke of your grandfather.', awakenText: 'Your dragon eyes wake. Fear slides off you, and power gathers when you look at it.',
    mods: [{ target: 'res:mana:max', mul: 1.15 }, { target: 'combat:def', add: 2 }, { target: 'check:courage', add: 2 }], awaken: { minAge: 14, maxAge: 45, triggers: ['stress', 'training'], chance: 0.12 } },
  { id: 'seers_mark', name: 'Seer’s Mark', kind: 'birthmark', tier: 4, nature: 'dormant', weight: W[4], heredity: 0.06,
    desc: 'A closed-eye shape on your brow, faint as a shadow.', awakenText: 'The seer’s mark opens. You know, sometimes, what comes next.',
    mods: [{ target: 'check:arcana', add: 2 }, { target: 'attr:luck', add: 2 }], awaken: { minAge: 14, maxAge: 50, triggers: ['mentor', 'event'], chance: 0.1 } },
  // ---------------------------------------------------------------- tier 5: legendary
  { id: 'crown_of_scars', name: 'Crown of Scars', kind: 'birthmark', tier: 5, nature: 'potent', weight: W[5], heredity: 0.04,
    desc: 'A ring of pale marks around your brow, like a crown that was taken off.', awakenText: 'The crown of scars burns. People stand straighter when you enter.',
    mods: [{ target: 'meter:influence', mul: 1.2 }, { target: 'attr:charisma', add: 3 }, { target: 'combat:atk', add: 2 }], awaken: { minAge: 16, maxAge: 50, triggers: ['event', 'stress'], chance: 0.08 } },
  // ---------------------------------------------------------------- tier 6: divine or profane (and sometimes mistaken)
  { id: 'dawn_brand', name: 'Dawn Brand', kind: 'birthmark', tier: 6, nature: 'potent', truth: 'divine', apparent: 'divine', weight: W[6], heredity: 0.02,
    desc: 'A sunburst over your heart that glows faintly at sunrise.', awakenText: 'The dawn brand blazes. Light comes when you call it, and the dead keep away.',
    mods: [{ target: 'xp:school:light', mul: 1.3 }, { target: 'combat:def', add: 3 }, { target: 'res:sanity:max', mul: 1.15 }], awaken: { minAge: 12, maxAge: 60, triggers: ['mentor', 'event', 'stress'], chance: 0.08 } },
  { id: 'ash_brand', name: 'Ash Brand', kind: 'birthmark', tier: 6, nature: 'potent', truth: 'profane', apparent: 'profane', weight: W[6], heredity: 0.02,
    desc: 'A grey handprint on your back that is cold to the touch.', awakenText: 'The ash brand wakes, cold and hungry. Shadow comes when you call it, and costs you.',
    mods: [{ target: 'xp:school:shadow', mul: 1.3 }, { target: 'combat:atk', add: 3 }, { target: 'res:sanity:max', mul: 0.9 }], awaken: { minAge: 12, maxAge: 60, triggers: ['stress', 'event'], chance: 0.08 } },
  { id: 'twilight_mark', name: 'Twilight Mark', kind: 'birthmark', tier: 6, nature: 'misunderstood', truth: 'divine', apparent: 'profane', weight: W[6], heredity: 0.02,
    desc: 'A dark crescent on your throat. The priests who saw it at your naming called it the mark of the Hollow.', awakenText: 'The twilight mark stirs, dark and warm. It does not feel like what they told you.',
    mods: [{ target: 'combat:def', add: 2 }, { target: 'check:arcana', add: 2 }], awaken: { minAge: 12, maxAge: 60, triggers: ['mentor', 'stress', 'event'], chance: 0.08 } },
  { id: 'void_eye', name: 'Void Eye', kind: 'eyes', tier: 6, nature: 'misunderstood', truth: 'profane', apparent: 'divine', weight: W[6], heredity: 0.02,
    desc: 'One eye entirely black. The temple called it a blessing and took a tithe for it.', awakenText: 'The void eye opens. It sees through things, and something on the other side sees back.',
    mods: [{ target: 'check:arcana', add: 3 }, { target: 'res:sanity:max', mul: 0.85 }, { target: 'combat:atk', add: 2 }], awaken: { minAge: 12, maxAge: 60, triggers: ['stress', 'event'], chance: 0.08 } },
]);
