/**
 * Weapon special abilities (§8.2). 25 regular abilities + 4 curses (tag 'curse': only roll on cursed Unique results;
 * 'cumbersome' is also the weight penalty carried by heavy armor patterns).
 *
 * `catalysts` = catalyst tags that bias the roll (×(1 + 3 × matches)). A catalyst contributes: an item's id + tags
 * (see items.content.ts), a potion's id + kind + tags (healing, stamina, mana, poison, bomb, beast, mutagen, …),
 * or a spell infusion `school:<id>` + that school's element.
 * `tag` = combat option kind (heal/buff/debuff/control/defend/flee/utility) or an element/option tag (attack).
 * Mod targets: attr:*, res:<id>:max, combat:atk|def|spd|hp, combat:kind:*, combat:taken:<element>, check:<label>,
 * standing:influence, price:sell, xp:<system>.
 */
import { content } from '../schemas';

export default content('weaponAbility', [
  // ---------------------------------------------------------------- common
  { id: 'keen', name: 'Keen', rarity: 'common', tag: 'precision',
    desc: 'An edge so fine it parts a falling hair. Your strikes find the gaps.',
    catalysts: ['gem', 'precision'], mods: [{ target: 'attr:agility', add: 1 }, { target: 'combat:tag:precision', mul: 1.15 }] },
  { id: 'crushing', name: 'Crushing', rarity: 'common', tag: 'heavy',
    desc: 'Weighted for the killing swing. Hits harder, recovers slower.',
    catalysts: ['earth', 'metal', 'gravity'], mods: [{ target: 'combat:atk', add: 2 }, { target: 'combat:spd', add: -1 }] },
  { id: 'balanced', name: 'Balanced', rarity: 'common',
    desc: 'Perfect weight and point of balance. It moves like part of your arm, guarding as easily as it cuts.',
    catalysts: ['air', 'metal'], mods: [{ target: 'combat:spd', add: 1 }, { target: 'combat:def', add: 1 }] },
  { id: 'nimble', name: 'Nimble', rarity: 'common', tag: 'flee',
    desc: 'Light enough to forget you carry it. Running away gets easier; standing your ground does not.',
    catalysts: ['air', 'feather', 'stamina'], mods: [{ target: 'combat:kind:flee', mul: 1.25 }, { target: 'combat:spd', add: 1 }] },

  // ---------------------------------------------------------------- uncommon
  { id: 'oathbound', name: 'Oathbound', rarity: 'uncommon',
    desc: 'Grows heavier in a liar\'s hand and lighter in an honest one. Strong while your Honor is high; sullen when it is not.',
    catalysts: ['holy', 'holy_symbol', 'light'],
    mods: [{ target: 'attr:might', add: 2, cond: { meter: { id: 'honor', min: 30 } } }, { target: 'combat:atk', add: -2, cond: { meter: { id: 'honor', max: -20 } } }] },
  { id: 'beastbane', name: 'Beastbane', rarity: 'uncommon', tag: 'beastbane',
    desc: 'Forged to kill things with fur and fang. Your own beasts smell it on you and keep their distance.',
    catalysts: ['beast_part', 'beast', 'poison'], mods: [{ target: 'combat:atk', add: 3 }, { target: 'check:tame', mul: 0.7 }] },
  { id: 'flameheart', name: 'Flameheart', rarity: 'uncommon', tag: 'fire',
    desc: 'The steel never fully cools. It bursts into flame on a hard swing and keeps your fingers warm in a blizzard.',
    catalysts: ['fire', 'bomb', 'heat'], mods: [{ target: 'combat:taken:ice', mul: 0.8 }, { target: 'combat:taken:water', mul: 1.1 }] },
  { id: 'frostbite', name: 'Frostbite', rarity: 'uncommon', tag: 'control',
    desc: 'Rime spreads from every wound it makes, slowing the blood and the legs of whatever it cuts.',
    catalysts: ['ice', 'frost', 'water'], mods: [{ target: 'combat:taken:fire', mul: 0.85 }] },
  { id: 'venomkiss', name: 'Venomkiss', rarity: 'uncommon', tag: 'debuff',
    desc: 'Hollow channels in the blade weep a venom you must re-brew each season. Not a weapon honest folk admire.',
    catalysts: ['poison', 'toxic', 'venom'], mods: [{ target: 'meter:infamy', mul: 1.1 }] },
  { id: 'guardian', name: 'Guardian', rarity: 'uncommon', tag: 'defend',
    desc: 'It turns blows almost by itself. Your guard closes before you think to close it.',
    catalysts: ['earth', 'metal', 'stamina', 'ward'], mods: [{ target: 'combat:def', add: 3 }] },
  { id: 'mindward', name: 'Mindward', rarity: 'uncommon', tag: 'defend',
    desc: 'A plain iron core that whispers voices quiet. Horror slides off you a little easier.',
    catalysts: ['mind', 'spirit', 'mana'], mods: [{ target: 'res:sanity:max', add: 10 }, { target: 'combat:taken:mind', mul: 0.7 }] },
  { id: 'gilded', name: 'Gilded', rarity: 'uncommon',
    desc: 'Gold leaf in the fuller and gems in the pommel. Merchants pay more to a hero who looks the part; thieves notice too.',
    catalysts: ['gold', 'gemstone', 'pearl', 'crown'], mods: [{ target: 'price:sell', mul: 1.1 }, { target: 'attr:charisma', add: 1 }, { target: 'combat:def', add: -1 }] },

  // ---------------------------------------------------------------- rare
  { id: 'lifedrinker', name: 'Lifedrinker', rarity: 'rare', tag: 'heal',
    desc: 'It drinks what it spills and shares the draught with you. Heals you as it wounds.',
    catalysts: ['blood', 'healing', 'vital'], mods: [{ target: 'res:health:max', add: 10 }] },
  { id: 'stormcaller', name: 'Stormcaller', rarity: 'rare', tag: 'lightning',
    desc: 'Lightning cracks from the point on a true strike. Your hair stands on end when you draw it.',
    catalysts: ['lightning', 'storm'], mods: [{ target: 'combat:atk', add: 2 }, { target: 'combat:taken:lightning', mul: 0.7 }] },
  { id: 'wardbreaker', name: 'Wardbreaker', rarity: 'rare', tag: 'debuff',
    desc: 'Runes along the spine unpick spells. Shields of light and wards of bone come apart where it strikes.',
    catalysts: ['arcane', 'void', 'runecraft'], mods: [{ target: 'check:arcana', add: 2 }] },
  { id: 'echoing', name: 'Echoing', rarity: 'rare', tag: 'sound',
    desc: 'Every blow rings twice, the second a heartbeat after the first. Duelists hate it; crowds love it.',
    catalysts: ['sound', 'echo'], mods: [{ target: 'check:duel', add: 3 }, { target: 'combat:spd', add: 1 }] },
  { id: 'sunbrand', name: 'Sunbrand', rarity: 'rare', tag: 'light',
    desc: 'It burns with a clean dawn light that the dead cannot look at. Warm courage runs up your arm.',
    catalysts: ['light', 'holy', 'solar'], mods: [{ target: 'combat:taken:shadow', mul: 0.8 }, { target: 'combat:taken:death', mul: 0.85 }, { target: 'res:sanity:max', add: 5 }] },
  { id: 'gravewhisper', name: 'Gravewhisper', rarity: 'rare', tag: 'debuff',
    desc: 'The dead it kills tell it things, and it tells you. You sleep worse for knowing them.',
    catalysts: ['death', 'shadow', 'undead_heal'], mods: [{ target: 'combat:taken:death', mul: 0.75 }, { target: 'res:sanity:max', add: -5 }] },
  { id: 'bloodfury', name: 'Bloodfury', rarity: 'rare', tag: 'buff',
    desc: 'The closer you come to death, the harder it bites. Wounded, you fight like a cornered wolf.',
    catalysts: ['blood', 'mutagen', 'beast'], mods: [{ target: 'combat:atk', mul: 1.2, cond: { res: { id: 'health', max: 50, pct: true } } }] },
  { id: 'shadowmeld', name: 'Shadowmeld', rarity: 'rare', tag: 'flee',
    desc: 'It drinks light. In its wielder\'s hand, shadows thicken enough to step into and vanish.',
    catalysts: ['shadow', 'veil', 'darkness'], mods: [{ target: 'combat:kind:flee', mul: 1.5 }, { target: 'attr:agility', add: 1 }] },
  { id: 'runebound', name: 'Runebound', rarity: 'rare', tag: 'buff',
    desc: 'Etched with focusing runes. Spells cast through it come easier; mages covet it.',
    catalysts: ['arcane', 'mana', 'reagent', 'runecraft'], mods: [{ target: 'res:mana:max', add: 10 }, { target: 'xp:magic', mul: 1.05 }] },
  { id: 'quakestrike', name: 'Quakestrike', rarity: 'rare', tag: 'control',
    desc: 'Driven into the ground, it makes the ground answer. Foes stagger and fall.',
    catalysts: ['earth', 'gravity', 'quake'], mods: [{ target: 'combat:kind:control', mul: 1.2 }] },

  // ---------------------------------------------------------------- epic
  { id: 'kingmaker', name: 'Kingmaker', rarity: 'epic',
    desc: 'A blade made to be seen at court. While you wield it, nobles lower their voices and raise their offers.',
    catalysts: ['crown', 'gold', 'silver_ring', 'gemstone'],
    mods: [{ target: 'standing:influence', add: 1 }, { target: 'attr:charisma', add: 2, cond: { service: 'court' } }] },
  { id: 'dragonfang', name: 'Dragonfang', rarity: 'epic', tag: 'fire',
    desc: 'Dragon-heat sleeps in the metal. It cleaves armor like bark, and fire bends away from its wielder.',
    catalysts: ['dragon', 'fire', 'beast_part'], mods: [{ target: 'combat:atk', add: 4 }, { target: 'combat:taken:fire', mul: 0.75 }] },
  { id: 'voidedge', name: 'Voidedge', rarity: 'epic', tag: 'void',
    desc: 'The edge is not quite there. It cuts what it touches and a little of what it does not. Looking at it too long hurts.',
    catalysts: ['void', 'space', 'arcane'], mods: [{ target: 'combat:atk', mul: 1.15 }, { target: 'res:sanity:max', add: -10 }] },

  // ---------------------------------------------------------------- legendary
  { id: 'second_dawn', name: 'Second Dawn', rarity: 'legendary', tag: 'heal',
    desc: 'Once a battle, when you fall, it burns like a sunrise and you stand up again.',
    catalysts: ['holy', 'healing', 'phoenix', 'elixir_of_life'], mods: [{ target: 'res:health:max', add: 20 }, { target: 'combat:hp', add: 15 }] },
  { id: 'fatebreaker', name: 'Fatebreaker', rarity: 'legendary', tag: 'buff',
    desc: 'It was forged to cut the threads the gods spin. Luck bends around you, and the odds stop meaning much.',
    catalysts: ['fate', 'time', 'star', 'philosophers_stone'], mods: [{ target: 'attr:luck', add: 3 }, { target: 'check:*', add: 1 }] },

  // ---------------------------------------------------------------- curses (only on cursed results)
  { id: 'bloodthirst', name: 'Bloodthirst', rarity: 'rare', tag: 'curse',
    desc: 'It wants to be used. Sheathed too long, it gnaws at your sleep and your temper.',
    mods: [{ target: 'res:sanity:max', add: -10 }, { target: 'meter:infamy', mul: 1.15 }, { target: 'combat:atk', add: 1 }] },
  { id: 'ill_omen', name: 'Ill Omen', rarity: 'rare', tag: 'curse',
    desc: 'Crows follow its bearer. Dice roll badly, deals sour and strangers make the sign against evil.',
    mods: [{ target: 'attr:luck', add: -3 }, { target: 'attr:charisma', add: -1 }] },
  { id: 'brittle', name: 'Brittle', rarity: 'uncommon', tag: 'curse',
    desc: 'A hidden flaw in the temper. It will hold until the moment it must not.',
    mods: [{ target: 'combat:def', add: -2 }, { target: 'price:sell', mul: 0.7 }] },
  { id: 'cumbersome', name: 'Cumbersome', rarity: 'common', tag: 'curse',
    desc: 'Dead weight. You tire fast and move like a mule in mud.',
    mods: [{ target: 'combat:spd', add: -1 }, { target: 'res:stamina:max', add: -10 }] },
]);
