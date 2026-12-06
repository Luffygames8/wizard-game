/**
 * Potions (§7). Owner: alchemy content agent.
 * Tags read by other systems (src/systems/alchemy/NOTES.md):
 *   beast_feed / catalyst (beasts), great_work (breakthroughs), element:<x> + power:N (combat), light / veil / speak_dead /
 *   water_breathing (capability `potion: 'tag:<tag>'`), plain element words (fire, ice, lightning, holy…) for smithing catalysts.
 * `effects` apply only when DRUNK outside combat; bombs and poisons are thrown in combat and hurt you if you drink them.
 * Value scale: common 6–14 · uncommon 18–40 · rare 50–90 · epic 120–260 · legendary priceless.
 */
import { content, type Effect } from '../schemas';

type In = { op: string } & Record<string, unknown>;
const E = (...effs: In[]) => effs as unknown as Effect[];
const res = (id: string, amount: number) => ({ op: 'res', id, amount });
const attr = (id: string, amount: number) => ({ op: 'attr', id, amount });

export default content('potion', [
  // ------------------------------------------------ restoratives
  { id: 'healing_draught', name: 'Healing Draught', desc: 'Red, thick and bitter. Closes cuts and dulls pain within a minute.', kind: 'healing', rarity: 'common',
    value: 10, toxicity: 4, effects: E(res('health', 20)), tags: ['power:8', 'heal'] },
  { id: 'greater_healing', name: 'Greater Healing Draught', desc: 'A deep crimson draught that knits bone. Soldiers trade a month’s pay for one.', kind: 'healing', rarity: 'uncommon',
    value: 30, toxicity: 7, effects: E(res('health', 45)), tags: ['power:14', 'heal'] },
  { id: 'regeneration_elixir', name: 'Regeneration Elixir', desc: 'Brewed on troll fat. Your flesh crawls back together, and itches for a week.', kind: 'healing', rarity: 'rare',
    value: 80, toxicity: 10, effects: E(res('health', 70)), tags: ['power:22', 'heal', 'regrowth'] },
  { id: 'burn_salve', name: 'Burn Salve', desc: 'A cool green paste every alchemist learns to make after their first explosion.', kind: 'healing', rarity: 'common',
    value: 12, toxicity: 1, effects: E(res('health', 8), { op: 'cure', id: 'alchemy_burns' }), tags: ['power:6', 'heal', 'ice'] },
  { id: 'stamina_tonic', name: 'Stamina Tonic', desc: 'Peppery and warming. Another mile, another shift, another round.', kind: 'stamina', rarity: 'common',
    value: 8, toxicity: 3, effects: E(res('stamina', 25)) },
  { id: 'vigor_draught', name: 'Vigor Draught', desc: 'Fighters’ fuel: hot, foul and bracing. Your hands stop shaking on the hilt.', kind: 'vigor', rarity: 'common',
    value: 14, toxicity: 5, effects: E(res('vigor', 20), res('stamina', 10)) },
  { id: 'mana_tonic', name: 'Mana Tonic', desc: 'Silver-blue and faintly fizzing. Refills a spent mind with borrowed moonlight.', kind: 'mana', rarity: 'common',
    value: 12, toxicity: 5, effects: E(res('mana', 20)) },
  { id: 'arcane_cordial', name: 'Arcane Cordial', desc: 'A violet liqueur that tastes of thunderstorms. Mages drink it before duels.', kind: 'mana', rarity: 'rare',
    value: 60, toxicity: 9, effects: E(res('mana', 50), res('focus', 10)), tags: ['arcane'] },
  { id: 'scholars_draught', name: 'Scholar’s Draught', desc: 'Clear, cold and sharpening. The page stops swimming; the formula falls into place.', kind: 'buff', rarity: 'common',
    value: 14, toxicity: 3, effects: E(res('focus', 15), res('mana', 10)), tags: ['power:6', 'mind'] },
  { id: 'clearhead_tonic', name: 'Clearhead Tonic', desc: 'Calms the night terrors and the voices that come after a bad dungeon.', kind: 'buff', rarity: 'common',
    value: 10, toxicity: 2, effects: E(res('sanity', 12)), tags: ['power:5', 'mind'] },

  // ------------------------------------------------ cures
  { id: 'antidote', name: 'Antidote', desc: 'Chalky and grey. It binds most poisons before they reach the heart.', kind: 'antidote', rarity: 'common',
    value: 10, toxicity: 0, effects: E(res('toxicity', -15)), tags: ['purify', 'cure_poison'] },
  { id: 'purging_tonic', name: 'Purging Tonic', desc: 'You will spend an unpleasant hour, and come out cleaner than you went in.', kind: 'antidote', rarity: 'uncommon',
    value: 28, toxicity: 0, effects: E(res('toxicity', -30), res('corruption', -5), res('stamina', -10)), tags: ['purify', 'cure_poison', 'holy'] },
  { id: 'panacea', name: 'Panacea', desc: 'The cure for all ills, or near enough. A batch can stop a plague in its tracks; guilds call it a great work.', kind: 'antidote', rarity: 'rare',
    value: 90, toxicity: 0, effects: E(res('toxicity', -50), res('health', 20), { op: 'cure', id: 'alchemy_burns' }), tags: ['purify', 'cure_poison', 'panacea', 'great_work', 'holy'] },

  // ------------------------------------------------ buffs & utility
  { id: 'glow_draught', name: 'Glow Draught', desc: 'Drink it and your skin glows like a lantern for a night. Your enemies see you coming.', kind: 'utility', rarity: 'common',
    value: 8, toxicity: 2, effects: E(res('sanity', 2)), tags: ['light'] },
  { id: 'night_eye_drops', name: 'Night-Eye Drops', desc: 'Two drops in each eye and the dark turns grey and clear, like a cat’s.', kind: 'utility', rarity: 'common',
    value: 12, toxicity: 3, effects: [], tags: ['light', 'night_sight'] },
  { id: 'veil_elixir', name: 'Veil Elixir', desc: 'A shimmering draught that slips you halfway out of the world. Wards, guards and the dead look through you.', kind: 'utility', rarity: 'uncommon',
    value: 35, toxicity: 6, effects: E(res('sanity', -3)), tags: ['veil', 'shadow'] },
  { id: 'gillwater', name: 'Gillwater', desc: 'Salty, slimy, and it lets you breathe water for an hour. Your neck itches afterward.', kind: 'utility', rarity: 'uncommon',
    value: 22, toxicity: 4, effects: [], tags: ['water_breathing', 'water'] },
  { id: 'ghostwalk_tonic', name: 'Ghostwalk Tonic', desc: 'You hear the dead for an hour, and they hear you. Not all of them are polite.', kind: 'utility', rarity: 'uncommon',
    value: 40, toxicity: 7, effects: E(res('sanity', -5)), tags: ['speak_dead', 'spirit'] },
  { id: 'soul_lantern_oil', name: 'Soul-Lantern Oil', desc: 'Pale oil that burns with a light the dead cannot bear. Underworld guides would kill for it.', kind: 'utility', rarity: 'rare',
    value: 85, toxicity: 4, effects: E(res('sanity', 10)), tags: ['light', 'ward', 'holy'] },
  { id: 'ironhide_tonic', name: 'Ironhide Tonic', desc: 'Your skin goes grey and leathery. Blades skid where they should bite.', kind: 'buff', rarity: 'uncommon',
    value: 28, toxicity: 6, effects: E(res('health', 10)), tags: ['power:12', 'defense', 'earth'] },
  { id: 'berserker_brew', name: 'Berserker Brew', desc: 'Clan warriors drink it before the shield wall. Afterward they do not remember who they killed.', kind: 'buff', rarity: 'uncommon',
    value: 26, toxicity: 10, effects: E(res('vigor', 30), res('sanity', -5)), tags: ['power:14', 'rage', 'blood'] },
  { id: 'quickening_draught', name: 'Quickening Draught', desc: 'Quicksilver and sunfire. The world slows to a crawl; your heart does not.', kind: 'buff', rarity: 'epic',
    value: 150, toxicity: 12, effects: E(res('stamina', 40), res('vigor', 20)), tags: ['power:24', 'haste', 'time'] },
  { id: 'lethe_draught', name: 'Lethe Draught', desc: 'River-water of forgetting, tamed. It washes away nightmares, guilt and the taint of dark magic. A great work.', kind: 'utility', rarity: 'epic',
    value: 240, toxicity: 10, effects: E(res('sanity', 60), res('corruption', -25)), tags: ['great_work', 'purify', 'spirit'] },
  { id: 'aurum_potabile', name: 'Aurum Potabile', desc: 'Drinkable gold, the masterpiece of the old masters. It strengthens the body for good. A great work.', kind: 'buff', rarity: 'epic',
    value: 260, toxicity: 8, effects: E({ op: 'resMax', id: 'health', amount: 5 }, res('health', 30)), tags: ['great_work', 'power:24', 'holy', 'crown'] },

  // ------------------------------------------------ bombs (thrown; drinking one is a terrible idea)
  { id: 'fire_bomb', name: 'Fire Bomb', desc: 'A clay flask of sulfur and ember that bursts into sticky flame.', kind: 'bomb', rarity: 'common',
    value: 14, toxicity: 10, effects: E(res('health', -15)), tags: ['element:fire', 'fire', 'power:12'] },
  { id: 'frost_bomb', name: 'Frost Bomb', desc: 'Shatters into a cloud of biting rime that locks joints and freezes blood.', kind: 'bomb', rarity: 'uncommon',
    value: 22, toxicity: 10, effects: E(res('health', -10)), tags: ['element:ice', 'ice', 'power:14'] },
  { id: 'smoke_pellet', name: 'Smoke Pellet', desc: 'A choking grey cloud. Thieves, duellists and cowards buy them by the dozen.', kind: 'bomb', rarity: 'common',
    value: 8, toxicity: 3, effects: [], tags: ['power:4', 'escape', 'smoke'] },
  { id: 'thunder_flask', name: 'Thunder Flask', desc: 'A sealed bottle of crackling blue. When it breaks, lightning finds the nearest steel.', kind: 'bomb', rarity: 'rare',
    value: 55, toxicity: 12, effects: E(res('health', -20)), tags: ['element:lightning', 'lightning', 'power:20'] },
  { id: 'dawnfire_flask', name: 'Dawnfire Flask', desc: 'Bottled sunrise. It barely singes the living; the dead burn like dry paper.', kind: 'bomb', rarity: 'rare',
    value: 60, toxicity: 8, effects: E(res('health', -12)), tags: ['element:light', 'holy', 'light', 'power:18'] },
  { id: 'dragonfire_flask', name: 'Dragonfire Flask', desc: 'Wyrm ember and saltpeter in a steel shell. Banned in every city with wooden roofs.', kind: 'bomb', rarity: 'rare',
    value: 90, toxicity: 15, illegal: true, effects: E(res('health', -35)), tags: ['element:fire', 'fire', 'dragon', 'power:26'] },

  // ------------------------------------------------ poisons & contraband
  { id: 'sleeping_draught', name: 'Sleeping Draught', desc: 'A few drops in the wine and the guard sleeps till noon. Drink it yourself and you lose a day, but wake rested.', kind: 'poison', rarity: 'common',
    value: 12, toxicity: 4, effects: E({ op: 'time', slots: 1 }, res('stamina', 20), res('sanity', 5)), tags: ['sleep', 'power:8'] },
  { id: 'blade_venom', name: 'Blade Venom', desc: 'A brown paste for arrowheads and knife-edges. Hunters use it; so do assassins. Only one is legal.', kind: 'poison', rarity: 'uncommon',
    value: 24, toxicity: 20, illegal: true, effects: E(res('health', -15)), tags: ['poison', 'power:12', 'nature'] },
  { id: 'widows_kiss', name: 'Widow’s Kiss', desc: 'Tasteless, colourless, and the doctors call it heart failure. Hanging offence in every kingdom.', kind: 'poison', rarity: 'rare',
    value: 80, toxicity: 35, illegal: true, effects: E(res('health', -40)), tags: ['poison', 'assassination', 'power:20'] },
  { id: 'mind_shackle', name: 'Mind Shackle', desc: 'A grey mist that makes the breather obedient for an hour and ashamed forever.', kind: 'poison', rarity: 'rare',
    value: 85, toxicity: 15, illegal: true, effects: E(res('sanity', -20)), tags: ['charm', 'mind', 'power:16'] },
  { id: 'dreamsmoke', name: 'Dreamsmoke', desc: 'Purple resin smoked in the back rooms of Saltmere. Bliss for an evening; the craving lasts longer.', kind: 'utility', rarity: 'uncommon',
    value: 36, toxicity: 14, illegal: true, effects: E(res('sanity', 20), res('stamina', -10)), tags: ['narcotic', 'mind'] },

  // ------------------------------------------------ beasts
  { id: 'beast_feed', name: 'Beast Feed', desc: 'Pressed cakes of berries, fat and herbs. Every tame animal comes running.', kind: 'beast', rarity: 'common',
    value: 6, toxicity: 1, effects: E(res('stamina', 5)), tags: ['beast_feed', 'beast_food'] },
  { id: 'catalyst_draught', name: 'Evolution Catalyst', desc: 'A churning amber brew. Fed to a bonded beast, it wakes what its blood remembers.', kind: 'beast', rarity: 'rare',
    value: 70, toxicity: 15, effects: [], tags: ['catalyst', 'beast_part', 'nature'] },

  // ------------------------------------------------ mutagens (permanent, with a price)
  { id: 'bull_mutagen', name: 'Bull Mutagen', desc: 'Your neck thickens and your shoulders broaden. So does your face, unfortunately.', kind: 'mutagen', rarity: 'rare',
    value: 70, toxicity: 25, effects: E(attr('might', 1), attr('charisma', -1)), tags: ['power:16', 'beast_part'] },
  { id: 'shadowcat_mutagen', name: 'Shadowcat Mutagen', desc: 'Your pupils slit and your step goes silent. Your thoughts go restless, and stay that way.', kind: 'mutagen', rarity: 'rare',
    value: 80, toxicity: 25, effects: E(attr('agility', 1), attr('willpower', -1)), tags: ['power:16', 'beast_part', 'shadow'] },
  { id: 'dragonblood_mutagen', name: 'Dragonblood Mutagen', desc: 'Scales at your wrists, fire in your veins. Children cry when you smile.', kind: 'mutagen', rarity: 'epic',
    value: 220, toxicity: 30, illegal: true, effects: E(attr('might', 1), { op: 'resMax', id: 'health', amount: 10 }, attr('charisma', -1)), tags: ['power:26', 'dragon', 'fire', 'beast_part'] },

  // ------------------------------------------------ transmutation & great works
  { id: 'aurum_tincture', name: 'Aurum Tincture', desc: 'A golden reagent that coaxes base metal toward gold. Mints license it; smugglers forge with it.', kind: 'transmutation', rarity: 'uncommon',
    value: 18, toxicity: 8, effects: E(res('health', -10)), tags: ['reagent', 'crown'] },
  { id: 'alkahest', name: 'Alkahest', desc: 'The universal solvent: it eats glass, steel and stone, and is kept in wax. A journeyman’s great work.', kind: 'utility', rarity: 'uncommon',
    value: 40, toxicity: 20, effects: E(res('health', -25)), tags: ['great_work', 'reagent', 'acid'] },
  { id: 'philosophers_stone', name: 'The Philosopher’s Stone', desc: 'A red stone, heavy as a star and warm as a hand. Lead turns to gold at its touch, and death steps back from its bearer.', kind: 'transmutation', rarity: 'legendary',
    value: 5000, toxicity: 0, effects: E(res('health', 100)), tags: ['great_work', 'reagent', 'legendary'] },
  { id: 'elixir_of_life', name: 'The Elixir of Life', desc: 'A green-gold elixir that turns back the clock of the body. The last ingredient was patience.', kind: 'healing', rarity: 'legendary',
    value: 5000, toxicity: 0, effects: E(res('health', 100), res('stamina', 100), res('toxicity', -100)), tags: ['great_work', 'power:34', 'legendary', 'heal'] },
]);
